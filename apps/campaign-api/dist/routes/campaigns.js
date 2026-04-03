import { Router } from "express";
import { z } from "zod";
import { pool } from "../db.js";
import { createCampaignSchema, updateCampaignSchema } from "../validation/campaign.js";
const listQuerySchema = z.object({
    status: z.string().optional(),
    client: z.string().optional(),
    q: z.string().optional(),
    sort: z.enum(["name", "client", "status", "spend", "budget", "created_at"]).optional().default("created_at"),
    order: z.enum(["asc", "desc"]).optional().default("desc"),
    page: z.coerce.number().int().positive().optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
export const campaignsRouter = Router();
campaignsRouter.get("/", async (req, res) => {
    const parsed = listQuerySchema.safeParse(req.query);
    if (!parsed.success) {
        return res.status(400).json({ error: "Invalid query", details: parsed.error.flatten() });
    }
    const { status, client, q, sort, order, page, limit } = parsed.data;
    const offset = (page - 1) * limit;
    const conditions = ["deleted_at IS NULL"];
    const params = [];
    let p = 1;
    if (status) {
        conditions.push(`status = $${p++}`);
        params.push(status);
    }
    if (client) {
        conditions.push(`client ILIKE $${p++}`);
        params.push(`%${client}%`);
    }
    if (q) {
        conditions.push(`(name ILIKE $${p} OR client ILIKE $${p})`);
        params.push(`%${q}%`);
        p++;
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const sortCol = sort === "name" || sort === "client" || sort === "status"
        ? sort
        : sort === "spend" || sort === "budget"
            ? sort
            : "created_at";
    const countSql = `SELECT COUNT(*)::int AS c FROM campaigns ${where}`;
    const count = await pool.query(countSql, params);
    const total = count.rows[0]?.c ?? 0;
    const dataSql = `
    SELECT id::text, name, client, status,
           budget::float8, spend::float8,
           impressions::text, clicks::text, conversions::text,
           created_at, updated_at
    FROM campaigns ${where}
    ORDER BY ${sortCol} ${order === "asc" ? "ASC" : "DESC"}
    LIMIT $${p++} OFFSET $${p++}
  `;
    params.push(limit, offset);
    const data = await pool.query(dataSql, params);
    const campaigns = data.rows.map((row) => ({
        id: row.id,
        name: row.name,
        client: row.client,
        status: row.status,
        budget: row.budget,
        spend: row.spend,
        impressions: Number(row.impressions),
        clicks: Number(row.clicks),
        conversions: Number(row.conversions),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    }));
    res.json({
        data: campaigns,
        meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
});
campaignsRouter.post("/", async (req, res) => {
    const parsed = createCampaignSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    const v = parsed.data;
    const r = await pool.query(`INSERT INTO campaigns (name, client, status, budget, spend, impressions, clicks, conversions)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING id::text, name, client, status, budget::float8, spend::float8,
               impressions::text, clicks::text, conversions::text, created_at, updated_at`, [v.name, v.client, v.status, v.budget, v.spend, v.impressions, v.clicks, v.conversions]);
    const row = r.rows[0];
    res.status(201).json({
        id: row.id,
        name: row.name,
        client: row.client,
        status: row.status,
        budget: row.budget,
        spend: row.spend,
        impressions: Number(row.impressions),
        clicks: Number(row.clicks),
        conversions: Number(row.conversions),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    });
});
const alertRuleBody = z.object({
    ruleType: z.enum(["ctr_min", "spend_pct_max"]),
    threshold: z.coerce.number().positive(),
    enabled: z.boolean().optional().default(true),
});
campaignsRouter.get("/:id/alert-rules", async (req, res) => {
    const r = await pool.query(`SELECT id, rule_type, threshold::float8, enabled FROM alert_rules WHERE campaign_id = $1 ORDER BY id`, [req.params.id]);
    if (!r.rowCount) {
        const exists = await pool.query(`SELECT 1 FROM campaigns WHERE id = $1 AND deleted_at IS NULL`, [
            req.params.id,
        ]);
        if (!exists.rowCount)
            return res.status(404).json({ error: "Campaign not found" });
    }
    res.json({
        campaignId: req.params.id,
        rules: r.rows.map((row) => ({
            id: row.id,
            ruleType: row.rule_type,
            threshold: row.threshold,
            enabled: row.enabled,
        })),
    });
});
campaignsRouter.post("/:id/alert-rules", async (req, res) => {
    const parsed = alertRuleBody.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    const ex = await pool.query(`SELECT 1 FROM campaigns WHERE id = $1 AND deleted_at IS NULL`, [
        req.params.id,
    ]);
    if (!ex.rowCount)
        return res.status(404).json({ error: "Campaign not found" });
    const v = parsed.data;
    const ins = await pool.query(`INSERT INTO alert_rules (campaign_id, rule_type, threshold, enabled)
     VALUES ($1,$2,$3,$4) RETURNING id, rule_type, threshold::float8, enabled`, [req.params.id, v.ruleType, v.threshold, v.enabled]);
    const row = ins.rows[0];
    res.status(201).json({
        id: row.id,
        ruleType: row.rule_type,
        threshold: row.threshold,
        enabled: row.enabled,
    });
});
campaignsRouter.get("/:id", async (req, res) => {
    const r = await pool.query(`SELECT id::text, name, client, status, budget::float8, spend::float8,
            impressions::text, clicks::text, conversions::text, created_at, updated_at
     FROM campaigns WHERE id = $1 AND deleted_at IS NULL`, [req.params.id]);
    if (!r.rowCount)
        return res.status(404).json({ error: "Campaign not found" });
    const row = r.rows[0];
    const impressions = Number(row.impressions);
    const clicks = Number(row.clicks);
    const ctr = impressions > 0 ? clicks / impressions : 0;
    const spend = Number(row.spend);
    const conversions = Number(row.conversions);
    const roas = spend > 0 ? (conversions * 100) / spend : 0;
    res.json({
        id: row.id,
        name: row.name,
        client: row.client,
        status: row.status,
        budget: row.budget,
        spend: row.spend,
        impressions,
        clicks,
        conversions,
        ctr,
        roas,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    });
});
campaignsRouter.put("/:id", async (req, res) => {
    const parsed = updateCampaignSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    const v = parsed.data;
    const colMap = [
        { key: "name", col: "name" },
        { key: "client", col: "client" },
        { key: "status", col: "status" },
        { key: "budget", col: "budget" },
        { key: "spend", col: "spend" },
        { key: "impressions", col: "impressions" },
        { key: "clicks", col: "clicks" },
        { key: "conversions", col: "conversions" },
    ];
    const sets = [];
    const params = [];
    let i = 1;
    for (const { key, col } of colMap) {
        const val = v[key];
        if (val === undefined)
            continue;
        sets.push(`${col} = $${i++}`);
        params.push(val);
    }
    if (sets.length === 0)
        return res.status(400).json({ error: "No fields to update" });
    sets.push(`updated_at = NOW()`);
    params.push(req.params.id);
    const sql = `
    UPDATE campaigns SET ${sets.join(", ")}
    WHERE id = $${i} AND deleted_at IS NULL
    RETURNING id::text, name, client, status, budget::float8, spend::float8,
              impressions::text, clicks::text, conversions::text, created_at, updated_at
  `;
    const r = await pool.query(sql, params);
    if (!r.rowCount)
        return res.status(404).json({ error: "Campaign not found" });
    const row = r.rows[0];
    res.json({
        id: row.id,
        name: row.name,
        client: row.client,
        status: row.status,
        budget: row.budget,
        spend: row.spend,
        impressions: Number(row.impressions),
        clicks: Number(row.clicks),
        conversions: Number(row.conversions),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    });
});
campaignsRouter.delete("/:id", async (req, res) => {
    const r = await pool.query(`UPDATE campaigns SET deleted_at = NOW(), updated_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING id::text`, [req.params.id]);
    if (!r.rowCount)
        return res.status(404).json({ error: "Campaign not found" });
    res.json({ id: r.rows[0].id, deleted: true });
});
