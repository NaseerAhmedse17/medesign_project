import bcrypt from "bcryptjs";
import { pool } from "./db.js";
const DEMO_EMAIL = "manager@agency.test";
const DEMO_PASSWORD = "agency123";
export async function seedIfEmpty() {
    const { rows } = await pool.query("SELECT COUNT(*)::text AS c FROM users");
    if (Number(rows[0]?.c) > 0)
        return;
    const password_hash = bcrypt.hashSync(DEMO_PASSWORD, 10);
    await pool.query(`INSERT INTO users (email, password_hash) VALUES ($1, $2)`, [DEMO_EMAIL, password_hash]);
    console.log(`Seeded demo user: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
    const campaigns = [
        {
            name: "Lumiere Summer Launch",
            client: "Lumiere Skincare",
            status: "active",
            budget: 50000,
            spend: 32450,
            impressions: 2400000,
            clicks: 48000,
            conversions: 1200,
        },
        {
            name: "Urban Fit Q2",
            client: "Urban Fit Co",
            status: "active",
            budget: 35000,
            spend: 31800,
            impressions: 1800000,
            clicks: 36000,
            conversions: 890,
        },
        {
            name: "CloudStack Awareness",
            client: "CloudStack Inc",
            status: "paused",
            budget: 120000,
            spend: 45000,
            impressions: 900000,
            clicks: 12000,
            conversions: 210,
        },
    ];
    for (const c of campaigns) {
        const r = await pool.query(`INSERT INTO campaigns (name, client, status, budget, spend, impressions, clicks, conversions)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id::text`, [c.name, c.client, c.status, c.budget, c.spend, c.impressions, c.clicks, c.conversions]);
        const id = r.rows[0].id;
        await pool.query(`INSERT INTO alert_rules (campaign_id, rule_type, threshold) VALUES
       ($1, 'ctr_min', 0.03),
       ($1, 'spend_pct_max', 0.9)`, [id]);
    }
    console.log("Seeded sample campaigns and default alert rules.");
}
