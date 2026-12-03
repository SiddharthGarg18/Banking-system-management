// MySQL connection pool - supports local env vars, Railway/Aiven URLs, and cloud SSL
const mysql = require('mysql2/promise');

function getDbConfig(overrides = {}) {
  const rawUrl = process.env.DATABASE_URL || process.env.MYSQL_URL || process.env.MYSQL_ADDON_URI;
  let config;
  let sslFromUrl = false;

  if (rawUrl) {
    const parsed = new URL(rawUrl);
    const sslMode = (parsed.searchParams.get('ssl-mode') || parsed.searchParams.get('sslmode') || parsed.searchParams.get('ssl') || '').toLowerCase();
    sslFromUrl = ['required', 'require', 'true', '1', 'verify_ca', 'verify_identity'].includes(sslMode);
    config = {
      host: parsed.hostname,
      port: Number(parsed.port) || 3306,
      user: decodeURIComponent(parsed.username || 'root'),
      password: decodeURIComponent(parsed.password || ''),
      database: decodeURIComponent(parsed.pathname.replace(/^\/+/, '') || 'bank_management_db'),
    };
  } else {
    config = {
      host: process.env.DB_HOST || process.env.MYSQLHOST || process.env.MYSQL_ADDON_HOST || 'localhost',
      port: Number(process.env.DB_PORT || process.env.MYSQLPORT || process.env.MYSQL_ADDON_PORT) || 3306,
      user: process.env.DB_USER || process.env.MYSQLUSER || process.env.MYSQL_ADDON_USER || 'root',
      password: process.env.DB_PASSWORD ?? process.env.MYSQLPASSWORD ?? process.env.MYSQL_ADDON_PASSWORD ?? '',
      database: process.env.DB_NAME || process.env.MYSQLDATABASE || process.env.MYSQL_ADDON_DB || 'bank_management_db',
    };
  }

  const sslEnv = String(process.env.DB_SSL || '').toLowerCase();
  if (sslEnv === 'true' || sslEnv === '1' || (sslFromUrl && sslEnv !== 'false' && sslEnv !== '0')) {
    config.ssl = {
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true',
      ...(process.env.DB_CA_CERT ? { ca: process.env.DB_CA_CERT.replace(/\\n/g, '\n') } : {}),
    };
  }

  return {
    ...config,
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 5,
    decimalNumbers: true, // return DECIMAL columns as JS numbers
    dateStrings: true,    // return DATE/DATETIME as plain strings (no timezone shifts)
    ...overrides,
  };
}

const pool = mysql.createPool(getDbConfig());
pool.getDbConfig = getDbConfig;

module.exports = pool;
