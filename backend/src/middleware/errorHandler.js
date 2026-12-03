// Central error handler: turns MySQL / app errors into clean JSON responses
function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  if (err.status) return res.status(err.status).json({ message: err.message });

  switch (err.code) {
    case 'ER_DUP_ENTRY':
      return res.status(409).json({ message: 'Duplicate value: a record with the same unique field (email, phone, username, IFSC ...) already exists' });
    case 'ER_NO_REFERENCED_ROW_2':
      return res.status(400).json({ message: 'Invalid reference: the related record does not exist' });
    case 'ER_ROW_IS_REFERENCED_2':
      return res.status(409).json({ message: 'Cannot delete: this record is used by other data' });
    case 'ER_CHECK_CONSTRAINT_VIOLATED':
      return res.status(400).json({ message: 'Invalid data: a database CHECK constraint was violated (check phone, email, IFSC, amount ...)' });
    case 'ER_SIGNAL_EXCEPTION': // raised by our triggers / stored procedures with SIGNAL
      return res.status(400).json({ message: err.sqlMessage });
    case 'ECONNREFUSED':
    case 'ECONNRESET':
    case 'ENOTFOUND':
    case 'ETIMEDOUT':
    case 'PROTOCOL_CONNECTION_LOST':
    case 'ER_ACCESS_DENIED_ERROR':
    case 'ER_BAD_DB_ERROR':
      return res.status(503).json({ message: 'Database connection problem. Check database settings.' });
    default:
      console.error(err);
      return res.status(500).json({ message: 'Something went wrong on the server' });
  }
}

module.exports = { notFound, errorHandler };
