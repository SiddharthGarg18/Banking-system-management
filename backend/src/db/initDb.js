// Initializes schema, sample data, stored procedures, and triggers in the configured MySQL database.
// Safe on managed cloud MySQL instances where CREATE DATABASE / DROP DATABASE privileges are restricted.
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { getDbConfig } = require('../config/db');

function resolveDatabaseDir() {
  const candidates = [
    path.resolve(__dirname, '../../../database'),
    path.resolve(__dirname, '../../database'),
  ];
  const found = candidates.find((dir) => fs.existsSync(path.join(dir, 'schema.sql')));
  if (!found) throw new Error('Could not locate database/schema.sql directory');
  return found;
}

function stripDatabaseDirectives(sql) {
  return sql
    .replace(/^\s*DROP\s+DATABASE\s+IF\s+EXISTS\s+[^;]+;\s*$/gim, '')
    .replace(/^\s*CREATE\s+DATABASE\s+[^;]*;\s*/gim, '')
    .replace(/^\s*USE\s+`?bank_management_db`?\s*;\s*$/gim, '');
}

// Parses SQL files that use DELIMITER $$ (procedures.sql / triggers.sql) into executable chunks.
function parseDelimiterBlocks(sql) {
  const chunks = [];
  let delimiter = ';';
  let buffer = '';

  for (const rawLine of sql.split(/\r?\n/)) {
    const delimMatch = rawLine.match(/^\s*DELIMITER\s+(\S+)\s*$/i);
    if (delimMatch) {
      if (buffer.trim()) chunks.push(buffer.trim());
      buffer = '';
      delimiter = delimMatch[1];
      continue;
    }

    buffer += `${rawLine}\n`;
    if (delimiter !== ';') {
      const trimmed = buffer.trimEnd();
      if (trimmed.endsWith(delimiter)) {
        const stmt = trimmed.slice(0, -delimiter.length).trim();
        if (stmt) chunks.push(stmt);
        buffer = '';
      }
    }
  }

  if (buffer.trim()) chunks.push(buffer.trim());
  return chunks;
}

async function connectWithRetry(config, attempts = 3, delayMs = 1500) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      return await mysql.createConnection(config);
    } catch (err) {
      lastErr = err;
      if (err.code === 'ER_BAD_DB_ERROR' && config.database) {
        const rootConfig = { ...config };
        delete rootConfig.database;
        const rootConn = await mysql.createConnection(rootConfig);
        try {
          await rootConn.query(
            `CREATE DATABASE IF NOT EXISTS \`${config.database.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
          );
        } finally {
          await rootConn.end();
        }
        return await mysql.createConnection(config);
      }
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastErr;
}

async function ensureDatabaseInitialized({ force = process.env.FORCE_DB_INIT === 'true' } = {}) {
  const cfg = getDbConfig({ multipleStatements: true, connectTimeout: 5000 });
  const conn = await connectWithRetry(cfg);

  try {
    const [tables] = await conn.query("SHOW TABLES LIKE 'users'");
    if (tables.length > 0 && !force) {
      return { initialized: false, reason: 'already_initialized' };
    }

    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('DROP TABLE IF EXISTS users, transactions, accounts, customers, employees, branches');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    const dbDir = resolveDatabaseDir();
    const readSql = (file) => stripDatabaseDirectives(fs.readFileSync(path.join(dbDir, file), 'utf8'));

    await conn.query(readSql('schema.sql'));
    await conn.query(readSql('sample_data.sql'));

    for (const file of ['procedures.sql', 'triggers.sql']) {
      for (const stmt of parseDelimiterBlocks(readSql(file))) {
        if (stmt.replace(/--.*$/gm, '').trim()) {
          await conn.query(stmt);
        }
      }
    }

    return { initialized: true };
  } finally {
    await conn.end();
  }
}

if (require.main === module) {
  ensureDatabaseInitialized({ force: process.argv.includes('--force') || process.env.FORCE_DB_INIT === 'true' })
    .then((res) => {
      console.log(res.initialized ? 'Database initialized successfully.' : 'Database already initialized (skipped).');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Database initialization failed:', err.message);
      process.exit(1);
    });
}

module.exports = { ensureDatabaseInitialized, parseDelimiterBlocks, stripDatabaseDirectives };
