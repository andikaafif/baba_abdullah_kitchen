import { Router, Request, Response } from 'express';
import { pool } from '../db/connection';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

/**
 * @openapi
 * /api/orders:
 *   get:
 *     summary: List orders with optional filters
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: from
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: to
 *         schema:
 *           type: string
 *           format: date
 */
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  const { status, from, to, page = '1', limit = '20' } = req.query as Record<string, string>;
  let sql = 'SELECT * FROM orders WHERE 1=1';
  const params: unknown[] = [];
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (from) { sql += ' AND DATE(created_at) >= ?'; params.push(from); }
  if (to) { sql += ' AND DATE(created_at) <= ?'; params.push(to); }
  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), (Number(page) - 1) * Number(limit));
  const [rows] = await pool.query<any[]>(sql, params);
  res.json(rows);
});

/**
 * @openapi
 * /api/orders/{id}:
 *   get:
 *     summary: Get order with items
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 */
router.get('/:id', authMiddleware, async (req: Request, res: Response) => {
  const [orders] = await pool.query<any[]>('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!orders[0]) { res.status(404).json({ error: 'Not found' }); return; }
  const [items] = await pool.query<any[]>(
    'SELECT * FROM order_items WHERE order_id = ?',
    [req.params.id]
  );
  res.json({ ...orders[0], items });
});

/**
 * @openapi
 * /api/orders:
 *   post:
 *     summary: Create order (from PWA checkout)
 *     tags: [Orders]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [customer_name, items, delivery_method, payment_method]
 *             properties:
 *               customer_name:
 *                 type: string
 *               customer_phone:
 *                 type: string
 *               customer_address:
 *                 type: string
 *               delivery_method:
 *                 type: string
 *               payment_method:
 *                 type: string
 *               notes:
 *                 type: string
 *               items:
 *                 type: array
 */
router.post('/', async (req: Request, res: Response) => {
  const {
    customer_name, customer_phone, customer_address,
    delivery_method, payment_method, notes, items,
  } = req.body as {
    customer_name: string;
    customer_phone?: string;
    customer_address?: string;
    delivery_method: string;
    payment_method: string;
    notes?: string;
    items: Array<{
      product_variant_id?: number;
      product_name: string;
      variant_label: string;
      quantity: number;
      unit_price: number;
      unit_cost?: number;
    }>;
  };

  // This endpoint is public (customer checkout), so the payload must be
  // validated before it reaches the database. Without this, a bad or hostile
  // client could post a negative quantity (which would *increase* stock) or a
  // negative price and corrupt both totals and inventory.
  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'items must be a non-empty array' });
    return;
  }
  if (!customer_name || !delivery_method || !payment_method) {
    res.status(400).json({ error: 'customer_name, delivery_method and payment_method are required' });
    return;
  }
  for (const item of items) {
    if (!Number.isInteger(item?.quantity) || item.quantity <= 0) {
      res.status(400).json({ error: 'Setiap item harus punya quantity berupa bilangan bulat positif.' });
      return;
    }
    if (!Number.isFinite(item?.unit_price) || item.unit_price < 0) {
      res.status(400).json({ error: 'Harga item tidak valid.' });
      return;
    }
  }

  const order_number = `ORD-${Date.now()}`;
  let total_price = 0;
  let profit = 0;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Resolve the real cost price of every line from the catalog, and re-check
    // stock inside the transaction so two concurrent orders cannot both sell
    // the last portion.
    //
    // Cost is read from the database rather than trusted from the client: the
    // storefront only knows the selling price, so taking unit_cost from the
    // payload recorded profit == revenue and inflated every profit report.
    //
    // Stock is counted in PIECES while the customer orders in units (packs or
    // servings), so each row carries its own `stock_per_sale` multiplier: a
    // "4 pcs" dimsum pack draws 4 pieces, a nasi portion draws 1. Deducting
    // the raw quantity (as before) left pieces unsold in the ledger.
    const lineMeta = new Map<number, { cost: number; stockQty: number }>();
    for (const item of items) {
      if (!item.product_variant_id) continue;
      const [rows] = await conn.query<any[]>(
        'SELECT stock, cost_price, stock_per_sale FROM product_variants WHERE id = ? FOR UPDATE',
        [item.product_variant_id]
      );
      if (!rows[0]) {
        await conn.rollback();
        res.status(400).json({ error: `Varian produk ${item.product_variant_id} tidak ditemukan.` });
        return;
      }
      const perSale = Math.max(1, Number(rows[0].stock_per_sale) || 1);
      const stockQty = item.quantity * perSale;
      if (Number(rows[0].stock) < stockQty) {
        await conn.rollback();
        res.status(409).json({
          error: `Stok tidak cukup untuk ${item.product_name ?? 'item'} (${item.variant_label ?? ''}). Tersedia ${rows[0].stock}, dibutuhkan ${stockQty}.`,
        });
        return;
      }
      lineMeta.set(Number(item.product_variant_id), {
        cost: Number(rows[0].cost_price),
        stockQty,
      });
    }

    for (const item of items) {
      const unitCost = item.product_variant_id
        ? (lineMeta.get(Number(item.product_variant_id))?.cost ?? 0)
        : Number(item.unit_cost ?? 0);
      total_price += item.unit_price * item.quantity;
      profit += (item.unit_price - unitCost) * item.quantity;
    }

    const [result] = await conn.query<any>(
      `INSERT INTO orders
        (order_number, customer_name, customer_phone, customer_address,
         delivery_method, payment_method, total_price, profit, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [order_number, customer_name, customer_phone, customer_address,
       delivery_method, payment_method, total_price, profit, notes]
    );
    const orderId = result.insertId;

    for (const item of items) {
      const subtotal = item.unit_price * item.quantity;
      const unitCost = item.product_variant_id
        ? (lineMeta.get(Number(item.product_variant_id))?.cost ?? 0)
        : Number(item.unit_cost ?? 0);
      const stockQty = item.product_variant_id
        ? (lineMeta.get(Number(item.product_variant_id))?.stockQty ?? item.quantity)
        : 0;
      await conn.query(
        `INSERT INTO order_items
          (order_id, product_variant_id, product_name, variant_label,
           quantity, stock_qty, unit_price, unit_cost, subtotal)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, item.product_variant_id ?? null, item.product_name,
         item.variant_label, item.quantity, stockQty, item.unit_price, unitCost, subtotal]
      );
      if (item.product_variant_id) {
        await conn.query(
          'UPDATE product_variants SET stock = stock - ? WHERE id = ?',
          [stockQty, item.product_variant_id]
        );
        await conn.query(
          'INSERT INTO inventory_logs (product_variant_id, change_qty, reason) VALUES (?, ?, ?)',
          [item.product_variant_id, -stockQty, `Order ${order_number}`]
        );
      }
    }
    await conn.commit();
    res.status(201).json({ id: orderId, order_number, total_price });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

/**
 * @openapi
 * /api/orders/{id}/status:
 *   patch:
 *     summary: Update order status
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 */
router.patch('/:id/status', authMiddleware, async (req: Request, res: Response) => {
  const { status } = req.body as { status: string };
  await pool.query('UPDATE orders SET status=? WHERE id=?', [status, req.params.id]);
  res.json({ id: req.params.id, status });
});

export default router;
