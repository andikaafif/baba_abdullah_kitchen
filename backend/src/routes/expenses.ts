import { Router, Request, Response } from 'express';
import { pool } from '../db/connection';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Helper: build date filter clause. `col` defaults to the business date that
// falls back to the record date, so bucketing survives an unknown expense_date.
function dateFilter(from?: string, to?: string, col = 'COALESCE(e.expense_date, DATE(e.created_at))') {
  const clauses: string[] = [];
  const params: string[] = [];
  if (from) { clauses.push(`${col} >= ?`); params.push(from); }
  if (to) { clauses.push(`${col} <= ?`); params.push(to); }
  return { clause: clauses.length ? ' AND ' + clauses.join(' AND ') : '', params };
}

/**
 * GET /api/expenses — List expenses with optional period filter
 * Query params: period (daily|weekly|monthly), from, to
 */
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { from, to } = req.query as Record<string, string>;
    const { clause, params } = dateFilter(from, to);
    const sql = `
      SELECT id, purpose, quantity, original_price, expense_date, expense_cost, created_at
      FROM expenses e
      WHERE 1=1 ${clause}
      ORDER BY COALESCE(e.expense_date, DATE(e.created_at)) DESC, e.created_at DESC
    `;
    const [rows] = await pool.query<any[]>(sql, params);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/expenses/summary — Aggregated expense totals by period
 */
router.get('/summary', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { period = 'daily', from, to } = req.query as Record<string, string>;
    const { clause, params } = dateFilter(from, to);

    // Bucket and label by the business date, falling back to the record date.
    const bizDate = 'COALESCE(e.expense_date, DATE(e.created_at))';
    let groupBy: string;
    let label: string;
    if (period === 'weekly') {
      groupBy = `YEARWEEK(${bizDate}, 1)`;
      label = `DATE_FORMAT(MIN(${bizDate}), '%Y-W%u')`;
    } else if (period === 'monthly') {
      groupBy = `DATE_FORMAT(${bizDate}, '%Y-%m')`;
      label = `DATE_FORMAT(${bizDate}, '%Y-%m')`;
    } else {
      groupBy = bizDate;
      label = bizDate;
    }

    const sql = `
      SELECT
        ${label} AS period_label,
        COUNT(*) AS item_count,
        SUM(expense_cost) AS total_expense,
        MAX(e.created_at) AS last_entry_at
      FROM expenses e
      WHERE 1=1 ${clause}
      GROUP BY ${groupBy}
      ORDER BY MIN(e.created_at) ASC
    `;
    const [rows] = await pool.query<any[]>(sql, params);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/expenses — Create a new expense
 */
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { purpose, quantity, original_price, expense_date } = req.body;
    if (!purpose || !quantity || !original_price) {
      res.status(400).json({ error: 'purpose, quantity, and original_price are required' });
      return;
    }
    // expense_date is optional; an empty string must become NULL, not '0000-00-00'.
    const expenseDate = expense_date ? String(expense_date).slice(0, 10) : null;
    const [result] = await pool.query<any>(
      'INSERT INTO expenses (purpose, quantity, original_price, expense_date) VALUES (?, ?, ?, ?)',
      [purpose, quantity, original_price, expenseDate]
    );
    res.status(201).json({ id: result.insertId, purpose, quantity, original_price, expense_date: expenseDate });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * DELETE /api/expenses/:id
 */
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    await pool.query('DELETE FROM expenses WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
