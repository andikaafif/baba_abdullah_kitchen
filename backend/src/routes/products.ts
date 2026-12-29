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
 * Attach the shared-library variant fields to each link row.
 * product_variants holds price/stock per product; the label and
 * piece count live once in `variants` and are joined in here.
 */
async function attachVariants(products: any[]) {
  const ids = products.map((p) => p.id);
  const map: Record<number, any[]> = {};
  if (ids.length === 0) return products;

  const [rows] = await pool.query<any[]>(
    `SELECT pv.id, pv.product_id, pv.variant_id, pv.price, pv.cost_price, pv.stock,
            pv.stock_per_sale, v.name AS label, v.pcs, v.sort_order
     FROM product_variants pv
     JOIN variants v ON v.id = pv.variant_id
     WHERE pv.product_id IN (${ids.map(() => '?').join(',')})
     ORDER BY v.sort_order, pv.id`,
    ids
  );
  for (const r of rows) {
    (map[r.product_id] ??= []).push(r);
  }
  return products.map((p) => ({ ...p, variants: map[p.id] ?? [] }));
}

/** Attach the add-ons each product is allowed to offer. */
async function attachAddons(products: any[]) {
  const ids = products.map((p) => p.id);
  const map: Record<number, any[]> = {};
  if (ids.length === 0) return products;

  const [rows] = await pool.query<any[]>(
    `SELECT pa.product_id, a.id, a.name, a.price, a.cost_price, a.sort_order
     FROM product_addons pa
     JOIN addons a ON a.id = pa.addon_id
     WHERE pa.product_id IN (${ids.map(() => '?').join(',')}) AND a.is_active = 1
     ORDER BY a.sort_order, a.id`,
    ids
  );
  for (const r of rows) {
    (map[r.product_id] ??= []).push({
      id: r.id, name: r.name, price: r.price, cost_price: r.cost_price,
    });
  }
  return products.map((p) => ({ ...p, addons: map[p.id] ?? [] }));
}

/**
 * @openapi
 * /api/products:
 *   get:
 *     summary: List products with variants, category, subcategory and add-ons
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: category_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: subcategory_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: is_active
 *         schema:
 *           type: integer
 *           enum: [0, 1]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Array of products
 */
router.get('/', async (req: Request, res: Response) => {
  const { category_id, subcategory_id, is_active, search } = req.query as Record<string, string>;
  let sql = `
    SELECT p.*, c.name AS category_name, c.slug AS category_slug,
           s.name AS subcategory_name, s.slug AS subcategory_slug
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN subcategories s ON s.id = p.subcategory_id
    WHERE 1=1
  `;
  const params: unknown[] = [];

  if (category_id) { sql += ' AND p.category_id = ?'; params.push(category_id); }
  if (subcategory_id) { sql += ' AND p.subcategory_id = ?'; params.push(subcategory_id); }
  if (is_active !== undefined) { sql += ' AND p.is_active = ?'; params.push(is_active); }
  if (search) { sql += ' AND p.name LIKE ?'; params.push(`%${search}%`); }

  sql += ' ORDER BY c.sort_order, s.sort_order, p.created_at DESC';

  const [rows] = await pool.query<any[]>(sql, params);
  res.json(await attachAddons(await attachVariants(rows)));
});

/**
 * @openapi
 * /api/products/{id}:
 *   get:
 *     summary: Get single product
 *     tags: [Products]
 */
router.get('/:id', async (req: Request, res: Response) => {
  const [rows] = await pool.query<any[]>(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
            s.name AS subcategory_name, s.slug AS subcategory_slug
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN subcategories s ON s.id = p.subcategory_id
     WHERE p.id = ?`,
    [req.params.id]
  );
  if (!rows[0]) { res.status(404).json({ error: 'Not found' }); return; }
  const [withVariants] = await attachVariants(rows);
  const [product] = await attachAddons([withVariants]);
  res.json(product);
});

/**
 * @openapi
 * /api/products:
 *   post:
 *     summary: Create product with variants
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name, category_id]
 *             properties:
 *               name:
 *                 type: string
 *               category_id:
 *                 type: integer
 *               subcategory_id:
 *                 type: integer
 *               description:
 *                 type: string
 *               photo:
 *                 type: string
 *                 format: binary
 *               variants:
 *                 type: string
 *                 description: JSON array of { variant_id, price, cost_price, stock }
 *               addon_ids:
 *                 type: string
 *                 description: JSON array of add-on ids
 */
router.post('/', authMiddleware, upload.single('photo'), async (req: Request, res: Response) => {
  const { name, category_id, subcategory_id, description, is_active } = req.body as Record<string, string>;
  const variantsRaw = req.body.variants as string | undefined;
  const addonIdsRaw = req.body.addon_ids as string | undefined;
  const photo_url = req.file
    ? `/uploads/${req.file.filename}`
    : (req.body.photo_url as string | undefined) || null;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query<any>(
      `INSERT INTO products (name, photo_url, category_id, subcategory_id, description, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, photo_url, category_id, subcategory_id || null, description, is_active ?? 1]
    );
    const productId = result.insertId;

    if (variantsRaw) {
      const variants = JSON.parse(variantsRaw) as Array<{
        variant_id: number; price: number; cost_price?: number; stock?: number;
        stock_per_sale?: number;
      }>;
      // product_variants has a unique (product_id, variant_id) key, so a
      // duplicate size in the payload would abort the whole transaction.
      const seen = new Set<number>();
      for (const v of variants) {
        if (v.variant_id == null || seen.has(v.variant_id)) continue;
        seen.add(v.variant_id);
        await conn.query(
          `INSERT INTO product_variants (product_id, variant_id, price, cost_price, stock, stock_per_sale)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [productId, v.variant_id, v.price, v.cost_price ?? 0, v.stock ?? 0, Math.max(1, Number(v.stock_per_sale) || 1)]
        );
      }
    }
    if (addonIdsRaw) {
      for (const addonId of JSON.parse(addonIdsRaw) as number[]) {
        await conn.query(
          'INSERT INTO product_addons (product_id, addon_id) VALUES (?, ?)',
          [productId, addonId]
        );
      }
    }
    await conn.commit();
    res.status(201).json({ id: productId, name, photo_url });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

/**
 * @openapi
 * /api/products/{id}:
 *   put:
 *     summary: Update product
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 */
router.put('/:id', authMiddleware, upload.single('photo'), async (req: Request, res: Response) => {
  const { name, category_id, subcategory_id, description, is_active } = req.body as Record<string, string>;
  const variantsRaw = req.body.variants as string | undefined;
  const addonIdsRaw = req.body.addon_ids as string | undefined;
  // Only touch the photo when one was supplied, so editing text fields
  // does not silently erase the product image.
  const hasPhoto = !!req.file || 'photo_url' in req.body;
  const newPhoto = req.file
    ? `/uploads/${req.file.filename}`
    : ((req.body.photo_url as string | undefined) || null);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(
      `UPDATE products SET name=?, category_id=?, subcategory_id=?, description=?,
       photo_url=IF(?, ?, photo_url),
       is_active=COALESCE(?, is_active), updated_at=NOW() WHERE id=?`,
      [name, category_id, subcategory_id || null, description,
       hasPhoto ? 1 : 0, newPhoto, is_active ?? null, req.params.id]
    );

    if (variantsRaw) {
      const variants = JSON.parse(variantsRaw) as Array<{
        variant_id: number; price: number; cost_price?: number; stock?: number;
        stock_per_sale?: number;
      }>;
      // Reconcile rather than delete-and-reinsert: order history and
      // inventory logs reference these rows by id.
      const [existing] = await conn.query<any[]>(
        'SELECT id, variant_id FROM product_variants WHERE product_id = ?',
        [req.params.id]
      );
      // De-duplicate: the unique (product_id, variant_id) key would reject
      // a repeated size and roll the whole update back.
      const seen = new Set<number>();
      const wanted = variants.filter((v) => {
        if (v.variant_id == null || seen.has(v.variant_id)) return false;
        seen.add(v.variant_id);
        return true;
      });
      const keepIds = new Set(wanted.map((v) => v.variant_id));

      for (const row of existing) {
        if (!keepIds.has(row.variant_id)) {
          await conn.query('DELETE FROM product_variants WHERE id = ?', [row.id]);
        }
      }
      for (const v of wanted) {
        const match = existing.find((e) => e.variant_id === v.variant_id);
        const perSale = Math.max(1, Number(v.stock_per_sale) || 1);
        if (match) {
          await conn.query(
            'UPDATE product_variants SET price=?, cost_price=?, stock=?, stock_per_sale=? WHERE id=?',
            [v.price, v.cost_price ?? 0, v.stock ?? 0, perSale, match.id]
          );
        } else {
          await conn.query(
            `INSERT INTO product_variants (product_id, variant_id, price, cost_price, stock, stock_per_sale)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [req.params.id, v.variant_id, v.price, v.cost_price ?? 0, v.stock ?? 0, perSale]
          );
        }
      }
    }

    if (addonIdsRaw !== undefined) {
      await conn.query('DELETE FROM product_addons WHERE product_id = ?', [req.params.id]);
      for (const addonId of JSON.parse(addonIdsRaw) as number[]) {
        await conn.query(
          'INSERT INTO product_addons (product_id, addon_id) VALUES (?, ?)',
          [req.params.id, addonId]
        );
      }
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
 * /api/products/{id}:
 *   delete:
 *     summary: Soft-delete product
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  await pool.query('UPDATE products SET is_active=0 WHERE id=?', [req.params.id]);
  res.json({ success: true });
});

/**
 * @openapi
 * /api/products/{id}/inventory:
 *   patch:
 *     summary: Update stock per variant
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 */
router.patch('/:id/inventory', authMiddleware, async (req: Request, res: Response) => {
  const updates = req.body.variants as Array<{
    variant_id: number; stock: number; change_qty?: number; reason?: string;
  }>;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const u of updates) {
      // `variant_id` here is the product_variants row id (the link),
      // which is what inventory_logs and orders reference.
      await conn.query('UPDATE product_variants SET stock=? WHERE id=? AND product_id=?', [
        u.stock, u.variant_id, req.params.id,
      ]);
      if (u.change_qty !== undefined) {
        await conn.query(
          'INSERT INTO inventory_logs (product_variant_id, change_qty, reason) VALUES (?, ?, ?)',
          [u.variant_id, u.change_qty, u.reason ?? 'manual adjustment']
        );
      }
    }
    await conn.commit();
    res.json({ success: true });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export default router;
