// Deposit / Withdraw / Transfer.
// The real work (validation, row locking, balance update, ledger insert,
// COMMIT / ROLLBACK) happens inside the MySQL stored procedures in
// database/procedures.sql. The API only calls them with parameters.
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');

// CALL returns [ [ {reference_number, balance_after} ], ResultSetHeader ]
const firstRow = (sets) => sets[0][0];

exports.deposit = asyncHandler(async (req, res) => {
  const { account_number, amount, description } = req.body;
  const [sets] = await pool.execute('CALL sp_deposit(?, ?, ?)', [account_number, Number(amount).toFixed(2), description || null]);
  const r = firstRow(sets);
  res.status(201).json({ message: 'Deposit successful', reference_number: r.reference_number, balance_after: Number(r.balance_after) });
});

exports.withdraw = asyncHandler(async (req, res) => {
  const { account_number, amount, description } = req.body;
  const [sets] = await pool.execute('CALL sp_withdraw(?, ?, ?)', [account_number, Number(amount).toFixed(2), description || null]);
  const r = firstRow(sets);
  res.status(201).json({ message: 'Withdrawal successful', reference_number: r.reference_number, balance_after: Number(r.balance_after) });
});

exports.transfer = asyncHandler(async (req, res) => {
  const { from_account, to_account, amount, description } = req.body;

  // A customer may transfer only from an account that belongs to him
  if (req.user.role === 'CUSTOMER') {
    const [rows] = await pool.execute('SELECT customer_id FROM accounts WHERE account_number = ?', [from_account]);
    if (!rows[0] || rows[0].customer_id !== req.user.customerId)
      throw new HttpError(403, 'You can only transfer money from your own accounts');
  }
  const [sets] = await pool.execute('CALL sp_transfer(?, ?, ?, ?)', [from_account, to_account, Number(amount).toFixed(2), description || null]);
  const r = firstRow(sets);
  res.status(201).json({ message: 'Transfer successful', reference_number: r.reference_number, balance_after: Number(r.balance_after) });
});
