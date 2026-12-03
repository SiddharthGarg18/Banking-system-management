const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { hashPassword } = require('../utils/password');

const COLUMNS = `c.customer_id, c.full_name, c.email, c.phone, c.address, c.date_of_birth, c.registration_date,
  (SELECT COUNT(*) FROM accounts a WHERE a.customer_id = c.customer_id) AS account_count`;

// GET /api/customers?search=name-or-id   (admin)
exports.list = asyncHandler(async (req, res) => {
  const search = (req.query.search || '').trim();
  let sql = `SELECT ${COLUMNS} FROM customers c`;
  const params = [];
  if (search) {
    sql += ' WHERE c.full_name LIKE ? OR CAST(c.customer_id AS CHAR) = ?';
    params.push(`%${search}%`, search);
  }
  sql += ' ORDER BY c.customer_id DESC';
  const [rows] = await pool.execute(sql, params);
  res.json(rows);
});

// GET /api/customers/:id   (admin, or the customer himself)
exports.getOne = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (req.user.role === 'CUSTOMER' && req.user.customerId !== id) throw new HttpError(403, 'You can only view your own profile');
  const [rows] = await pool.execute(`SELECT ${COLUMNS} FROM customers c WHERE c.customer_id = ?`, [id]);
  if (!rows[0]) throw new HttpError(404, 'Customer not found');
  res.json(rows[0]);
});

// POST /api/customers   optional username + password also creates a customer login
exports.create = asyncHandler(async (req, res) => {
  const { full_name, email, phone, address, date_of_birth, username, password } = req.body;
  if ((username && !password) || (!username && password)) throw new HttpError(400, 'Provide both username and password to create a login');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction(); // customer + login are saved together or not at all
    const [r] = await conn.execute(
      'INSERT INTO customers (full_name, email, phone, address, date_of_birth) VALUES (?, ?, ?, ?, ?)',
      [full_name, email, phone, address, date_of_birth]);
    if (username) {
      await conn.execute(
        'INSERT INTO users (username, password_hash, role, customer_id) VALUES (?, ?, ?, ?)',
        [username, await hashPassword(password), 'CUSTOMER', r.insertId]);
    }
    await conn.commit();
    res.status(201).json({ message: 'Customer created', id: r.insertId });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// PUT /api/customers/:id
exports.update = asyncHandler(async (req, res) => {
  const { full_name, email, phone, address, date_of_birth } = req.body;
  const [r] = await pool.execute(
    `UPDATE customers SET full_name = ?, email = ?, phone = ?, address = ?, date_of_birth = ? WHERE customer_id = ?`,
    [full_name, email, phone, address, date_of_birth, req.params.id]);
  if (!r.affectedRows) throw new HttpError(404, 'Customer not found');
  res.json({ message: 'Customer updated' });
});

// DELETE /api/customers/:id  - only allowed when the customer has no accounts
exports.remove = asyncHandler(async (req, res) => {
  const [[{ n }]] = await pool.execute('SELECT COUNT(*) AS n FROM accounts WHERE customer_id = ?', [req.params.id]);
  if (n > 0) throw new HttpError(409, 'Cannot delete: this customer still has bank accounts (banking records must be kept)');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute('DELETE FROM users WHERE customer_id = ?', [req.params.id]);
    const [r] = await conn.execute('DELETE FROM customers WHERE customer_id = ?', [req.params.id]);
    if (!r.affectedRows) throw new HttpError(404, 'Customer not found');
    await conn.commit();
    res.json({ message: 'Customer deleted' });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});
