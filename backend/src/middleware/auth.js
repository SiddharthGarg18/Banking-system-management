// Token-based authentication (JWT) + role-based access control
const jwt = require('jsonwebtoken');

// Logged-out tokens are remembered here until the server restarts
const revokedTokens = new Set();

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Authentication required' });
  try {
    const p = jwt.verify(token, process.env.JWT_SECRET);
    if (revokedTokens.has(p.jti)) throw new Error('revoked');
    req.user = { userId: Number(p.sub), role: p.role, customerId: p.customerId || null, jti: p.jti };
    next();
  } catch (e) {
    res.status(401).json({ message: 'Session expired or invalid. Please log in again.' });
  }
}

// authorize('ADMIN') -> only admins may continue
const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ message: 'You do not have permission to perform this action' });

module.exports = { authenticate, authorize, revokedTokens };
