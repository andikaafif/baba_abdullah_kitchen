import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { pool } from '../db/connection';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

const uploadDir = process.env.UPLOAD_DIR || 'uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

/**
 * Attach each package's component items (real product variants), so the
 * dashboard can show what is inside and stock can be drawn down on sale.
 */
async function attachItems(packages: any[]) {
  const ids = packages.map((p) => p.id);
  const map: Record<number, any[]> = {};
  if (ids.length === 0) return packages;

  const [rows] = await pool.query<any[]>(
    `SELECT pi.id, pi.package_id, pi.quantity,
            pv.id AS product_variant_id, pv.price, pv.stock, pv.stock_per_sale,
            p.id AS product_id, p.name AS product_name,
            v.name AS variant_name, c.name AS category_name
     FROM package_items pi
     JOIN product_variants pv ON pv.id = pi.product_variant_id
     JOIN products p ON p.id = pv.product_id
     JOIN variants v ON v.id = pv.variant_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE pi.package_id IN (${ids.map(() => '?').join(',')})
     ORDER BY pi.id`,
    ids
  );
  for (const r of rows) {
    (map[r.package_id] ??= []).push(r);
  }
  return packages.map((p) => ({
    ...p,
    items: map[p.id] ?? [],
    // How many packages the current component stock can actually make.
    // Each component line consumes quantity * stock_per_sale pieces, so a
    // bundle drawn from pieces (dimsum) runs out faster than its unit count.
    available: (map[p.id] ?? []).reduce(
      (min, it) => Math.min(min, Math.floor(it.stock / (it.quantity * Math.max(1, Number(it.stock_per_sale) || 1)))),
      Number.POSITIVE_INFINITY
    ),
  })).map((p) => ({
    ...p,
    available: Number.isFinite(p.available) ? p.available : 0,
  }));
}

/**
 * @openapi
 * /api/packages:
 *   get:
 *     summary: List packages with their component items
 *     tags: [Packages]
 *     parameters:
 *       - in: query
 *         name: is_active
 *         schema:
 *           type: integer
 *           enum: [0, 1]
 */
router.get('/', async (req: Request, res: Response) => {
  const { is_active } = req.query as Record<string, string>;
  let sql = 'SELECT * FROM packages WHERE 1=1';
  const params: unknown[] = [];
  if (is_active !== undefined) { sql += ' AND is_active = ?'; params.push(is_active); }
  sql += ' ORDER BY sort_order, name';

  const [rows] = await pool.query<any[]>(sql, params);
  res.json(await attachItems(rows));
});

/**
 * @openapi
 * /api/packages/{id}:
 *   get:
 *     summary: Get single package with items
 *     tags: [Packages]
 */
router.get('/:id', async (req: Request, res: Response) => {
  const [rows] = await pool.query<any[]>('SELECT * FROM packages WHERE id = ?', [req.params.id]);
  if (!rows[0]) { res.status(404).json({ error: 'Not found' }); return; }
  const [pkg] = await attachItems(rows);
  res.json(pkg);
});

/** Parse the items JSON body into a clean array. */
function parseItems(raw: unknown): Array<{ product_variant_id: number; quantity: number }> {
  if (!raw) return [];
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  return (parsed as Array<{ product_variant_id: number; quantity?: number }>).map((i) => ({
    product_variant_id: i.product_variant_id,
    quantity: i.quantity ?? 1,
  }));
}

async function saveItems(conn: any, packageId: number, items: Array<{ product_variant_id: number; quantity: number }>) {
  await conn.query('DELETE FROM package_items WHERE package_id = ?', [packageId]);
  for (const it of items) {
    await conn.query(
      'INSERT INTO package_items (package_id, product_variant_id, quantity) VALUES (?, ?, ?)',
      [packageId, it.product_variant_id, it.quantity]
    );
  }
}

/**
 * @openapi
 * /api/packages:
 *   post:
 *     summary: Create package with component items
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 */
router.post('/', authMiddleware, upload.single('photo'), async (req: Request, res: Response) => {
  const { name, description, price, cost_price, sort_order, is_active } = req.body as Record<string, string>;
  const photo_url = req.file
    ? `/uploads/${req.file.filename}`
    : (req.body.photo_url as string | undefined) || null;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query<any>(
      `INSERT INTO packages (name, photo_url, description, price, cost_price, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, photo_url, description ?? null, price ?? 0, cost_price ?? 0, sort_order ?? 0, is_active ?? 1]
    );
    const packageId = result.insertId;
    await saveItems(conn, packageId, parseItems(req.body.items));
    await conn.commit();
    res.status(201).json({ id: packageId, name });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

/**
 * @openapi
 * /api/packages/{id}:
 *   put:
 *     summary: Update package
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 */
router.put('/:id', authMiddleware, upload.single('photo'), async (req: Request, res: Response) => {
  const { name, description, price, cost_price, sort_order, is_active } = req.body as Record<string, string>;
  // Replace the photo only when the client actually supplied one; an omitted
  // photo_url must leave the stored image alone rather than wipe it.
  const hasPhoto = !!req.file || 'photo_url' in req.body;
  const newPhoto = req.file
    ? `/uploads/${req.file.filename}`
    : ((req.body.photo_url as string | undefined) || null);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(
      `UPDATE packages SET name=?, description=?, price=?, cost_price=?,
       photo_url=IF(?, ?, photo_url),
       sort_order=COALESCE(?, sort_order), is_active=COALESCE(?, is_active),
       updated_at=NOW() WHERE id=?`,
      [name, description ?? null, price ?? 0, cost_price ?? 0,
       hasPhoto ? 1 : 0, newPhoto,
       sort_order ?? null, is_active ?? null, req.params.id]
    );
    if (req.body.items !== undefined) {
      await saveItems(conn, Number(req.params.id), parseItems(req.body.items));
    }
    await conn.commit();
    res.json({ id: req.params.id, name });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

/**
 * @openapi
 * /api/packages/{id}:
 *   delete:
 *     summary: Soft-delete package
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  await pool.query('UPDATE packages SET is_active=0 WHERE id=?', [req.params.id]);
  res.json({ success: true });
});

export default router;
