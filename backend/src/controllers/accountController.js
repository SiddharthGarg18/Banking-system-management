const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');

const SELECT = `SELECT a.account_id, a.account_number, a.account_type, a.balance, a.account_status, a.opening_date,
       a.customer_id, c.full_name AS customer_name, a.branch_id, b.branch_name, b.ifsc_code
  FROM accounts a
  JOIN customers c ON c.customer_id = a.customer_id
  JOIN branches  b ON b.branch_id   = a.branch_id`;

// Customers may only touch their own accounts
function assertAccess(req, account) {
  if (req.user.role === 'CUSTOMER' && account.customer_id !== req.user.customerId)
    throw new HttpError(403, 'You can only access your own accounts');
}

async function findAccount(id) {
  const [rows] = await pool.execute(`${SELECT} WHERE a.account_id = ?`, [id]);
  if (!rows[0]) throw new HttpError(404, 'Account not found');
  return rows[0];
}

// GET /api/accounts?q=&type=&status=&branch_id=
exports.list = asyncHandler(async (req, res) => {
  const where = [];
  const params = [];
  if (req.user.role === 'CUSTOMER') { where.push('a.customer_id = ?'); params.push(req.user.customerId); }
  const { q, type, status, branch_id } = req.query;
  if (q) { where.push('(a.account_number LIKE ? OR c.full_name LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (type) { where.push('a.account_type = ?'); params.push(type); }
  if (status) { where.push('a.account_status = ?'); params.push(status); }
  if (branch_id) { where.push('a.branch_id = ?'); params.push(branch_id); }
  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY a.account_id DESC`;
  const [rows] = await pool.execute(sql, params);
  res.json(rows);
});

// GET /api/accounts/:id
exports.getOne = asyncHandler(async (req, res) => {
  const account = await findAccount(req.params.id);
  assertAccess(req, account);
  res.json(account);
});

// POST /api/accounts  (admin)  body: customer_id, branch_id, account_type, initial_deposit?
exports.create = asyncHandler(async (req, res) => {
  const { customer_id, branch_id, account_type } = req.body;
  const initial = Number(req.body.initial_deposit || 0);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // Account number = 1 + 3-digit branch code + 8 random digits (retry if it already exists)
    let accountId, accountNumber;
    for (let attempt = 0; attempt < 5 && !accountId; attempt++) {
      accountNumber = '1' + String(branch_id).padStart(3, '0') + String(Math.floor(Math.random() * 1e8)).padStart(8, '0');
      try {
        const [r] = await conn.execute(
          'INSERT INTO accounts (customer_id, branch_id, account_number, account_type, balance) VALUES (?, ?, ?, ?, ?)',
          [customer_id, branch_id, accountNumber, account_type, initial]);
        accountId = r.insertId;
      } catch (e) {
        if (e.code !== 'ER_DUP_ENTRY' || !/account_number/.test(e.sqlMessage)) throw e;
      }
    }
    if (!accountId) throw new HttpError(500, 'Could not generate a unique account number. Try again.');

    if (initial > 0) { // opening deposit is recorded in the ledger as well
      const ref = 'OPN' + Date.now() + String(accountId).padStart(3, '0');
      await conn.execute(
        `INSERT INTO transactions (account_id, transaction_type, amount, balance_after, description, reference_number)
         VALUES (?, 'DEPOSIT', ?, ?, 'Opening deposit', ?)`, [accountId, initial, initial, ref]);
    }
    await conn.commit();
    res.status(201).json({ message: 'Account created', id: accountId, account_number: accountNumber });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// PATCH /api/accounts/:id/status  (admin)  body: { status }
exports.updateStatus = asyncHandler(async (req, res) => {
  const [r] = await pool.execute('UPDATE accounts SET account_status = ? WHERE account_id = ?', [req.body.status, req.params.id]);
  if (!r.affectedRows) throw new HttpError(404, 'Account not found');
  res.json({ message: `Account status changed to ${req.body.status}` });
});

// GET /api/accounts/:id/statement?from=YYYY-MM-DD&to=YYYY-MM-DD
exports.statement = asyncHandler(async (req, res) => {
  const account = await findAccount(req.params.id);
  assertAccess(req, account);

  const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
  const from = isDate(req.query.from) ? req.query.from : '1970-01-01';
  const to = isDate(req.query.to) ? req.query.to : '2999-12-31';

  // Opening balance = balance_after of the last transaction BEFORE the start date
  const [[open]] = await pool.execute(
    `SELECT COALESCE((SELECT balance_after FROM transactions
                       WHERE account_id = ? AND transaction_date < ?
                       ORDER BY transaction_date DESC, transaction_id DESC LIMIT 1), 0) AS opening_balance`,
    [account.account_id, from]);

  const [transactions] = await pool.execute(
    `SELECT t.transaction_id, t.transaction_date, t.reference_number, t.transaction_type,
            t.description, t.amount, t.balance_after
       FROM transactions t
      WHERE t.account_id = ? AND t.transaction_date >= ? AND t.transaction_date < DATE_ADD(?, INTERVAL 1 DAY)
      ORDER BY t.transaction_date, t.transaction_id`, [account.account_id, from, to]);

  const credit = ['DEPOSIT', 'TRANSFER_IN'];
  const total_credits = transactions.filter((t) => credit.includes(t.transaction_type)).reduce((s, t) => s + t.amount, 0);
  const total_debits = transactions.filter((t) => !credit.includes(t.transaction_type)).reduce((s, t) => s + t.amount, 0);
  const closing_balance = transactions.length ? transactions[transactions.length - 1].balance_after : open.opening_balance;

  res.json({ account, from: isDate(req.query.from) ? from : null, to: isDate(req.query.to) ? to : null,
             opening_balance: open.opening_balance, total_credits, total_debits, closing_balance, transactions });
});
