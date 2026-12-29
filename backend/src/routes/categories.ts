import { Router, Request, Response } from 'express';
import { pool } from '../db/connection';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

const toSlug = (s: string) =>
  String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * @openapi
 * /api/categories:
 *   get:
 *     summary: List categories, each with its subcategories and product count
 *     tags: [Categories]
 *     responses:
 *       200:
 *         description: Array of categories
 */
router.get('/', async (_req: Request, res: Response) => {
  const [rows] = await pool.query<any[]>(
    `SELECT c.*,
            (SELECT COUNT(*) FROM products p
              WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
     FROM categories c
     ORDER BY c.sort_order, c.name`
  );

  const [subs] = await pool.query<any[]>(
    `SELECT s.*,
            (SELECT COUNT(*) FROM products p
              WHERE p.subcategory_id = s.id AND p.is_active = 1) AS product_count
     FROM subcategories s
     ORDER BY s.sort_order, s.name`
  );

  res.json(rows.map((c) => ({
    ...c,
    subcategories: subs.filter((s) => s.category_id === c.id),
  })));
});

/**
 * @openapi
 * /api/categories/{id}:
 *   get:
 *     summary: Get single category with subcategories
 *     tags: [Categories]
 */
router.get('/:id', async (req: Request, res: Response) => {
  const [rows] = await pool.query<any[]>('SELECT * FROM categories WHERE id = ?', [req.params.id]);
  if (!rows[0]) { res.status(404).json({ error: 'Not found' }); return; }
  const [subs] = await pool.query<any[]>(
    'SELECT * FROM subcategories WHERE category_id = ? ORDER BY sort_order, name',
    [req.params.id]
  );
  res.json({ ...rows[0], subcategories: subs });
});

/**
 * @openapi
 * /api/categories:
 *   post:
 *     summary: Create category
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 */
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  const { name, slug, sort_order, is_active } = req.body as {
    name: string; slug?: string; sort_order?: number; is_active?: number;
  };
  const finalSlug = slug || toSlug(name);
  const [result] = await pool.query<any>(
    'INSERT INTO categories (name, slug, sort_order, is_active) VALUES (?, ?, ?, ?)',
    [name, finalSlug, sort_order ?? 0, is_active ?? 1]
  );
  res.status(201).json({ id: result.insertId, name, slug: finalSlug });
});

/**
 * @openapi
 * /api/categories/{id}:
 *   put:
 *     summary: Update category
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 */
router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  const { name, slug, sort_order, is_active } = req.body as {
    name: string; slug?: string; sort_order?: number; is_active?: number;
  };
  const finalSlug = slug || toSlug(name);
  // COALESCE keeps the stored value when a field is omitted, so a partial
  // update (e.g. only toggling is_active) cannot reset sort_order to 0.
  await pool.query(
    `UPDATE categories
     SET name=?, slug=?, sort_order=COALESCE(?, sort_order), is_active=COALESCE(?, is_active)
     WHERE id=?`,
    [name, finalSlug, sort_order ?? null, is_active ?? null, req.params.id]
  );
  res.json({ id: req.params.id, name, slug: finalSlug });
});

/**
 * @openapi
 * /api/categories/{id}:
 *   delete:
 *     summary: Delete category (also removes its subcategories)
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  const [products] = await pool.query<any[]>(
    'SELECT COUNT(*) AS n FROM products WHERE category_id = ?',
    [req.params.id]
  );
  if (Number(products[0].n) > 0) {
    res.status(409).json({
      error: `Kategori masih dipakai oleh ${products[0].n} produk. Pindahkan atau hapus produk tersebut dulu.`,
    });
    return;
  }
  await pool.query('DELETE FROM categories WHERE id=?', [req.params.id]);
  res.json({ success: true });
});

export default router;
