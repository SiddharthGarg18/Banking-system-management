// BankEase backend entry point
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./src/config/db');
const routes = require('./src/routes');
const { notFound, errorHandler } = require('./src/middleware/errorHandler');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and set it.');
  process.exit(1);
}

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  console.log(`BankEase API running on http://localhost:${PORT}`);
  try {
    await pool.query('SELECT 1');
    console.log('MySQL connected');
  } catch (e) {
    console.error('MySQL connection FAILED:', e.message);
  }
});
