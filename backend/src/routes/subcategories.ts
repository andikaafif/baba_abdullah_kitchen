import { Router, Request, Response } from 'express';
import { pool } from '../db/connection';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

const toSlug = (s: string) =>
  String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * @openapi
 * /api/subcategories:
 *   get:
 *     summary: List subcategories, optionally filtered by category
 *     tags: [Subcategories]
 *     parameters:
 *       - in: query
 *         name: category_id
 *         schema:
 *           type: integer
 */
router.get('/', async (req: Request, res: Response) => {
  const { category_id } = req.query as Record<string, string>;
  let sql = `
    SELECT s.*, c.name AS category_name,
           (SELECT COUNT(*) FROM products p
             WHERE p.subcategory_id = s.id AND p.is_active = 1) AS product_count
    FROM subcategories s
    JOIN categories c ON c.id = s.category_id
    WHERE 1=1
  `;
  const params: unknown[] = [];
  if (category_id) { sql += ' AND s.category_id = ?'; params.push(category_id); }
  sql += ' ORDER BY c.sort_order, s.sort_order, s.name';

  const [rows] = await pool.query<any[]>(sql, params);
  res.json(rows);
});

/**
 * @openapi
 * /api/subcategories:
 *   post:
 *     summary: Create subcategory
 *     tags: [Subcategories]
 *     security:
 *       - bearerAuth: []
 */
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  const { category_id, name, slug, sort_order, is_active } = req.body as {
    category_id: number; name: string; slug?: string;
    sort_order?: number; is_active?: number;
  };
  if (!category_id) {
    res.status(400).json({ error: 'category_id is required' });
    return;
  }
  const finalSlug = slug || toSlug(name);
  const [result] = await pool.query<any>(
    'INSERT INTO subcategories (category_id, name, slug, sort_order, is_active) VALUES (?, ?, ?, ?, ?)',
    [category_id, name, finalSlug, sort_order ?? 0, is_active ?? 1]
  );
  res.status(201).json({ id: result.insertId, category_id, name, slug: finalSlug });
});

/**
 * @openapi
 * /api/subcategories/{id}:
 *   put:
 *     summary: Update subcategory
 *     tags: [Subcategories]
 *     security:
 *       - bearerAuth: []
 */
router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  const { category_id, name, slug, sort_order, is_active } = req.body as {
    category_id: number; name: string; slug?: string;
    sort_order?: number; is_active?: number;
  };
  const finalSlug = slug || toSlug(name);
  // COALESCE keeps stored values for fields the client omitted.
  await pool.query(
    `UPDATE subcategories
     SET category_id=?, name=?, slug=?, sort_order=COALESCE(?, sort_order),
         is_active=COALESCE(?, is_active)
     WHERE id=?`,
    [category_id, name, finalSlug, sort_order ?? null, is_active ?? null, req.params.id]
  );
  res.json({ id: req.params.id, name, slug: finalSlug });
});

/**
 * @openapi
 * /api/subcategories/{id}:
 *   delete:
 *     summary: Delete subcategory (products keep existing, unlinked)
 *     tags: [Subcategories]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  // products.subcategory_id is ON DELETE SET NULL, so products survive
  // and simply sit directly under their category afterwards.
  await pool.query('DELETE FROM subcategories WHERE id=?', [req.params.id]);
  res.json({ success: true });
});

export default router;
