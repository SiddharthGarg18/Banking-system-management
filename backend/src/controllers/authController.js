const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { verifyPassword } = require('../utils/password');
const { revokedTokens } = require('../middleware/auth');

// POST /api/auth/login   body: { username, password, role }  (role = ADMIN | CUSTOMER)
exports.login = asyncHandler(async (req, res) => {
  const { username, password, role } = req.body;
  const [rows] = await pool.execute(
    `SELECT u.user_id, u.username, u.password_hash, u.role, u.customer_id, c.full_name
       FROM users u LEFT JOIN customers c ON c.customer_id = u.customer_id
      WHERE u.username = ?`, [username]);
  const user = rows[0];
  const ok = user && (await verifyPassword(password, user.password_hash)) && (!role || role === user.role);
  if (!ok) throw new HttpError(401, 'Invalid username, password or login type');

  const token = jwt.sign(
    { role: user.role, customerId: user.customer_id },
    process.env.JWT_SECRET,
    { subject: String(user.user_id), expiresIn: process.env.JWT_EXPIRES_IN || '8h', jwtid: crypto.randomUUID() });

  // password_hash is deliberately NOT sent back
  res.json({
    token,
    user: { userId: user.user_id, username: user.username, role: user.role,
            customerId: user.customer_id, name: user.full_name || 'Administrator' },
  });
});

// POST /api/auth/logout  - the token is blacklisted so it cannot be reused
exports.logout = (req, res) => {
  revokedTokens.add(req.user.jti);
  res.json({ message: 'Logged out successfully' });
};

// GET /api/auth/me
exports.me = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT u.user_id, u.username, u.role, u.customer_id, c.full_name
       FROM users u LEFT JOIN customers c ON c.customer_id = u.customer_id
      WHERE u.user_id = ?`, [req.user.userId]);
  if (!rows[0]) throw new HttpError(401, 'User no longer exists');
  const u = rows[0];
  res.json({ userId: u.user_id, username: u.username, role: u.role, customerId: u.customer_id, name: u.full_name || 'Administrator' });
});
