// BankEase backend entry point
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const pool = require('./src/config/db');
const routes = require('./src/routes');
const { ensureDatabaseInitialized } = require('./src/db/initDb');
const { notFound, errorHandler } = require('./src/middleware/errorHandler');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and set it.');
  process.exit(1);
}

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const app = express();
app.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true);
    const normalized = origin.replace(/\/+$/, '');
    if (allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) return cb(null, true);
    return cb(null, false);
  },
}));
app.use(express.json());

const distDir = path.resolve(__dirname, '../frontend/dist');
const indexHtml = path.join(distDir, 'index.html');
const hasFrontendBuild = fs.existsSync(indexHtml);
if (hasFrontendBuild) {
  app.use(express.static(distDir));
}

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected' });
  } catch (e) {
    res.json({ status: 'ok', db: 'error', message: e.message });
  }
});

app.use('/api', routes);
app.use('/api', notFound);

if (hasFrontendBuild) {
  app.get('*', (req, res) => res.sendFile(indexHtml));
} else {
  app.use(notFound);
}
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function start() {
  if (process.env.AUTO_INIT_DB === 'true') {
    try {
      const res = await ensureDatabaseInitialized();
      console.log(res.initialized ? 'Database initialized from database/*.sql' : 'Database already initialized');
    } catch (e) {
      console.error('Auto database initialization FAILED:', e.message);
    }
  }

  app.listen(PORT, async () => {
    console.log(`BankEase server running on port ${PORT}`);
    try {
      await pool.query('SELECT 1');
      console.log('MySQL connected');
    } catch (e) {
      console.error('MySQL connection FAILED:', e.message);
    }
  });
}

start();
