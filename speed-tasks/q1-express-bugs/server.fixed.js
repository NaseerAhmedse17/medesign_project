/**
 * Section 3 Q1 — Fixed version (illustrative).
 */
const express = require("express");
const pg = require("pg");

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const app = express();
app.use(express.json());

app.get("/campaigns/:id", async (req, res) => {
  const { id } = req.params;
  const r = await pool.query(
    `SELECT * FROM campaigns WHERE id = $1 AND deleted_at IS NULL`,
    [id]
  );
  if (!r.rowCount) return res.status(404).json({ error: "Not found" });
  return res.json(r.rows[0]);
});

app.post("/campaigns", async (req, res) => {
  try {
    const { name } = req.body;
    const r = await pool.query(
      `INSERT INTO campaigns (name, client, status, budget, spend, impressions, clicks, conversions)
       VALUES ($1, 'x', 'draft', 0, 0, 0, 0, 0) RETURNING *`,
      [name]
    );
    return res.status(201).json(r.rows[0]);
  } catch (e) {
    return res.status(500).json({ error: "Internal error" });
  }
});

app.get("/boom", async (req, res) => {
  try {
    const r = await pool.query("SELECT * FROM missing_table_xyz");
    return res.json(r.rows);
  } catch (e) {
    return res.status(500).json({ error: "Query failed" });
  }
});

app.get("/first", async (req, res) => {
  const r = await pool.query("SELECT * FROM campaigns LIMIT 1");
  const row = r.rows[0];
  if (!row) return res.status(404).json({ error: "No campaigns" });
  return res.json({ campaign: row.name?.toUpperCase?.() ?? "" });
});

app.listen(3999, () => console.log("fixed server on 3999"));
