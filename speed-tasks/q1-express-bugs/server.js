/**
 * Section 3 Q1 — INTENTIONALLY BUGGY Express + SQL sample.
 * Find: incorrect responses, SQL injection, and logic errors.
 */
const express = require("express");
const pg = require("pg");

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const app = express();
app.use(express.json());

// Bug 1: SQL injection — user input concatenated into query
app.get("/campaigns/:id", async (req, res) => {
  const { id } = req.params;
  const sql = `SELECT * FROM campaigns WHERE id = '${id}'`;
  const r = await pool.query(sql);
  res.json(r.rows[0]);
});

// Bug 2: wrong status code on success
app.post("/campaigns", async (req, res) => {
  const { name } = req.body;
  const r = await pool.query(
    `INSERT INTO campaigns (name, client, status, budget, spend, impressions, clicks, conversions)
     VALUES ($1, 'x', 'draft', 0, 0, 0, 0, 0) RETURNING *`,
    [name]
  );
  res.status(404).json(r.rows[0]);
});

// Bug 3: async error not handled (missing try/catch; may crash process)
app.get("/boom", async (req, res) => {
  const r = await pool.query("SELECT * FROM missing_table_xyz");
  res.json(r.rows);
});

// Bug 4: incorrect JSON shape / missing null check
app.get("/first", async (req, res) => {
  const r = await pool.query("SELECT * FROM campaigns LIMIT 1");
  res.json({ campaign: r.rows[0].name.toUpperCase() });
});

app.listen(3999, () => console.log("buggy server on 3999"));
