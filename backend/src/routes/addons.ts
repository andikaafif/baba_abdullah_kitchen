import { Router, Request, Response } from 'express';
import { pool } from '../db/connection';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

/**
 * @openapi
 * /api/addons:
 *   get:
 *     summary: List add-ons with the products that offer them
 *     description: >
 *       An add-on is defined once here, then ticked on for the products that
 *       may offer it, so customers only ever see valid combinations.
 *     tags: [Add-ons]
 */
router.get('/', async (_req: Request, res: Response) => {
  const [rows] = await pool.query<any[]>(
    'SELECT * FROM addons ORDER BY sort_order, name'
  );
  const [links] = await pool.query<any[]>(
    `SELECT pa.addon_id, p.id, p.name
     FROM product_addons pa
     JOIN products p ON p.id = pa.product_id
     ORDER BY p.name`
  );
  res.json(rows.map((a) => ({
    ...a,
    products: links
      .filter((l) => l.addon_id === a.id)
      .map((l) => ({ id: l.id, name: l.name })),
  })));
});

/**
 * @openapi
 * /api/addons:
 *   post:
 *     summary: Create add-on
 *     tags: [Add-ons]
 *     security:
 *       - bearerAuth: []
 */
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  const { name, price, cost_price, sort_order, is_active } = req.body as {
    name: string; price: number; cost_price?: number;
    sort_order?: number; is_active?: number;
  };
  if (!name) { res.status(400).json({ error: 'name is required' }); return; }
  try {
    const [result] = await pool.query<any>(
      'INSERT INTO addons (name, price, cost_price, sort_order, is_active) VALUES (?, ?, ?, ?, ?)',
      [name, price ?? 0, cost_price ?? 0, sort_order ?? 0, is_active ?? 1]
    );
    res.status(201).json({ id: result.insertId, name, price });
  } catch (err: any) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ error: `Add-on "${name}" sudah ada.` });
      return;
    }
    throw err;
  }
});

/**
 * @openapi
 * /api/addons/{id}:
 *   put:
 *     summary: Update add-on
 *     tags: [Add-ons]
 *     security:
 *       - bearerAuth: []
 */
router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  const { name, price, cost_price, sort_order, is_active } = req.body as {
    name: string; price: number; cost_price?: number;
    sort_order?: number; is_active?: number;
  };
  try {
    // Only overwrite the fields the client actually sent, so a form that omits
    // is_active cannot silently re-activate a disabled add-on.
    await pool.query(
      `UPDATE addons
       SET name=?, price=?, cost_price=?,
           sort_order=COALESCE(?, sort_order),
           is_active=COALESCE(?, is_active)
       WHERE id=?`,
      [name, price ?? 0, cost_price ?? 0, sort_order ?? null, is_active ?? null, req.params.id]
    );
    res.json({ id: req.params.id, name, price });
  } catch (err: any) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ error: `Add-on "${name}" sudah ada.` });
      return;
    }
    throw err;
  }
});

/**
 * @openapi
 * /api/addons/{id}:
 *   delete:
 *     summary: Delete add-on
 *     tags: [Add-ons]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  await pool.query('DELETE FROM addons WHERE id=?', [req.params.id]);
  res.json({ success: true });
});

export default router;
