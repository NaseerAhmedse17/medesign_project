import { Router } from "express";
import { pool } from "../db.js";

export const alertsRouter = Router();

alertsRouter.get("/", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const offset = (page - 1) * limit;

  const total = await pool.query<{ c: string }>(
    `SELECT COUNT(*)::text AS c FROM alerts`
  );
  const r = await pool.query(
    `SELECT id::text, campaign_id::text, alert_type, message, read_at, created_at
     FROM alerts ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  res.json({
    data: r.rows.map((row: (typeof r.rows)[number]) => ({
      id: row.id,
      campaignId: row.campaign_id,
      alertType: row.alert_type,
      message: row.message,
      readAt: row.read_at,
      createdAt: row.created_at,
    })),
    meta: { page, limit, total: Number(total.rows[0]?.c || 0) },
  });
});

alertsRouter.patch("/:id/read", async (req, res) => {
  const r = await pool.query(
    `UPDATE alerts SET read_at = COALESCE(read_at, NOW()) WHERE id = $1 RETURNING id::text`,
    [req.params.id]
  );
  if (!r.rowCount) return res.status(404).json({ error: "Alert not found" });
  res.json({ id: r.rows[0].id, read: true });
});
