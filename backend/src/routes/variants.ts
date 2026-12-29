import { Router, Request, Response } from 'express';
import { pool } from '../db/connection';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

/**
 * @openapi
 * /api/variants:
 *   get:
 *     summary: List the shared variant library
 *     description: >
 *       Variants (4 pcs, 6 pcs, 12 pcs) are defined once here and reused by
 *       every product, so labels stay consistent across the whole menu.
 *     tags: [Variants]
 */
router.get('/', async (_req: Request, res: Response) => {
  const [rows] = await pool.query<any[]>(
    `SELECT v.*,
            (SELECT COUNT(*) FROM product_variants pv WHERE pv.variant_id = v.id) AS product_count
     FROM variants v
     ORDER BY v.sort_order, v.pcs, v.id`
  );
  res.json(rows);
});

/**
 * @openapi
 * /api/variants:
 *   post:
 *     summary: Add a variant to the shared library
 *     tags: [Variants]
 *     security:
 *       - bearerAuth: []
 */
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  const { name, pcs, sort_order } = req.body as {
    name: string; pcs?: number; sort_order?: number;
  };
  if (!name) { res.status(400).json({ error: 'name is required' }); return; }
  try {
    const [result] = await pool.query<any>(
      'INSERT INTO variants (name, pcs, sort_order) VALUES (?, ?, ?)',
      [name, pcs ?? null, sort_order ?? 0]
    );
    res.status(201).json({ id: result.insertId, name, pcs: pcs ?? null });
  } catch (err: any) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ error: `Varian "${name}" sudah ada.` });
      return;
    }
    throw err;
  }
});

/**
 * @openapi
 * /api/variants/{id}:
 *   put:
 *     summary: Update a variant
 *     tags: [Variants]
 *     security:
 *       - bearerAuth: []
 */
router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  const { name, pcs, sort_order } = req.body as {
    name: string; pcs?: number; sort_order?: number;
  };
  try {
    // `pcs` is nullable, so an omitted field must keep its value while an
    // explicit null must clear it — COALESCE alone cannot express both.
    const sets = ['name = ?'];
    const args: unknown[] = [name];
    if ('pcs' in req.body) { sets.push('pcs = ?'); args.push(pcs ?? null); }
    if (sort_order !== undefined) { sets.push('sort_order = ?'); args.push(sort_order); }
    args.push(req.params.id);

    await pool.query(`UPDATE variants SET ${sets.join(', ')} WHERE id = ?`, args);
    res.json({ id: req.params.id, name, pcs: pcs ?? null });
  } catch (err: any) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ error: `Varian "${name}" sudah ada.` });
      return;
    }
    throw err;
  }
});

/**
 * @openapi
 * /api/variants/{id}:
 *   delete:
 *     summary: Delete a variant (only when no product uses it)
 *     tags: [Variants]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  const [used] = await pool.query<any[]>(
    'SELECT COUNT(*) AS n FROM product_variants WHERE variant_id = ?',
    [req.params.id]
  );
  if (Number(used[0].n) > 0) {
    res.status(409).json({
      error: `Varian ini masih dipakai oleh ${used[0].n} produk. Lepas dulu dari produk tersebut.`,
    });
    return;
  }
  await pool.query('DELETE FROM variants WHERE id=?', [req.params.id]);
  res.json({ success: true });
});

export default router;
