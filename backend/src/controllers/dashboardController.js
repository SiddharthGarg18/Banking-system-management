const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/dashboard/stats  (admin) - every number comes from live MySQL queries
exports.stats = asyncHandler(async (req, res) => {
  const [[totals]] = await pool.execute(`
    SELECT (SELECT COUNT(*) FROM customers) AS total_customers,
           (SELECT COUNT(*) FROM accounts)  AS total_accounts,
           (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE transaction_type = 'DEPOSIT')    AS total_deposits,
           (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE transaction_type = 'WITHDRAWAL') AS total_withdrawals,
           (SELECT COALESCE(SUM(balance), 0) FROM accounts) AS total_balance`);

  const [accountsByType] = await pool.execute(
    `SELECT account_type, COUNT(*) AS total, COALESCE(SUM(balance), 0) AS balance FROM accounts GROUP BY account_type`);

  const [accountsByStatus] = await pool.execute(
    `SELECT account_status, COUNT(*) AS total FROM accounts GROUP BY account_status`);

  const [monthlyDesc] = await pool.execute(`
    SELECT DATE_FORMAT(transaction_date, '%Y-%m') AS month,
           SUM(CASE WHEN transaction_type = 'DEPOSIT'    THEN amount ELSE 0 END) AS deposits,
           SUM(CASE WHEN transaction_type = 'WITHDRAWAL' THEN amount ELSE 0 END) AS withdrawals
      FROM transactions
     GROUP BY DATE_FORMAT(transaction_date, '%Y-%m')
     ORDER BY month DESC LIMIT 6`);

  const [branchSummary] = await pool.execute(`
    SELECT b.branch_name, COUNT(a.account_id) AS accounts, COALESCE(SUM(a.balance), 0) AS balance
      FROM branches b LEFT JOIN accounts a ON a.branch_id = b.branch_id
     GROUP BY b.branch_id, b.branch_name ORDER BY b.branch_id`);

  const [recent] = await pool.execute(`
    SELECT t.transaction_id, t.transaction_date, t.reference_number, t.transaction_type, t.amount,
           a.account_number, c.full_name AS customer_name
      FROM transactions t
      JOIN accounts a ON a.account_id = t.account_id
      JOIN customers c ON c.customer_id = a.customer_id
     ORDER BY t.transaction_date DESC, t.transaction_id DESC LIMIT 8`);

  res.json({ totals, accountsByType, accountsByStatus, monthly: monthlyDesc.reverse(), branchSummary, recent });
});
