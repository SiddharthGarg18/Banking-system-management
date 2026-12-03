// Generic list/create/update/delete for simple tables (branches, employees).
// Table and column names come from OUR code (never from the user);
// all VALUES are passed as ? parameters, so SQL injection is not possible.
const pool = require('../config/db');
const asyncHandler = require('./asyncHandler');
const HttpError = require('./httpError');

module.exports = function crud({ table, pk, fields, listSql, label }) {
  const clean = (v) => (v === '' || v === undefined ? null : v);
  return {
    list: asyncHandler(async (req, res) => {
      const [rows] = await pool.execute(listSql);
      res.json(rows);
    }),
    create: asyncHandler(async (req, res) => {
      const cols = fields.filter((f) => req.body[f] !== undefined && req.body[f] !== '');
      const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`;
      const [r] = await pool.execute(sql, cols.map((c) => req.body[c]));
      res.status(201).json({ message: `${label} created`, id: r.insertId });
    }),
    update: asyncHandler(async (req, res) => {
      const sql = `UPDATE ${table} SET ${fields.map((f) => `${f} = ?`).join(', ')} WHERE ${pk} = ?`;
      const [r] = await pool.execute(sql, [...fields.map((f) => clean(req.body[f])), req.params.id]);
      if (!r.affectedRows) throw new HttpError(404, `${label} not found`);
      res.json({ message: `${label} updated` });
    }),
    remove: asyncHandler(async (req, res) => {
      const [r] = await pool.execute(`DELETE FROM ${table} WHERE ${pk} = ?`, [req.params.id]);
      if (!r.affectedRows) throw new HttpError(404, `${label} not found`);
      res.json({ message: `${label} deleted` });
    }),
  };
};
