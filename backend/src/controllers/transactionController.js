const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/transactions?type=&account=&from=&to=&q=
// Admin sees every transaction; a customer sees only transactions of their own accounts.
exports.list = asyncHandler(async (req, res) => {
  const where = [];
  const params = [];
  if (req.user.role === 'CUSTOMER') { where.push('a.customer_id = ?'); params.push(req.user.customerId); }
  const { type, account, from, to, q } = req.query;
  if (type) { where.push('t.transaction_type = ?'); params.push(type); }
  if (account) { where.push('a.account_number = ?'); params.push(account); }
  if (from) { where.push('t.transaction_date >= ?'); params.push(from); }
  if (to) { where.push('t.transaction_date < DATE_ADD(?, INTERVAL 1 DAY)'); params.push(to); }
  if (q) { where.push('(t.reference_number LIKE ? OR c.full_name LIKE ? OR a.account_number LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`); }

  const sql = `SELECT t.transaction_id, t.transaction_date, t.reference_number, t.transaction_type, t.amount,
                      t.balance_after, t.description, a.account_number, c.full_name AS customer_name,
                      ra.account_number AS related_account_number
                 FROM transactions t
                 JOIN accounts  a  ON a.account_id  = t.account_id
                 JOIN customers c  ON c.customer_id = a.customer_id
                 LEFT JOIN accounts ra ON ra.account_id = t.related_account_id
                ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
                ORDER BY t.transaction_date DESC, t.transaction_id DESC
                LIMIT 500`;
  const [rows] = await pool.execute(sql, params);
  res.json(rows);
});
