import { pool } from "./db.js";
import type { Server as IoServer } from "socket.io";

export async function evaluateAlertsAndEmit(io: IoServer) {
  const { rows: campaigns } = await pool.query<{
    id: string;
    spend: string;
    budget: string;
    impressions: string;
    clicks: string;
  }>(
    `SELECT id::text, spend::text, budget::text, impressions::text, clicks::text
     FROM campaigns WHERE deleted_at IS NULL`
  );

  for (const c of campaigns) {
    const spend = Number(c.spend);
    const budget = Number(c.budget);
    const impressions = Number(c.impressions);
    const clicks = Number(c.clicks);
    const ctr = impressions > 0 ? clicks / impressions : 0;
    const spendPct = budget > 0 ? spend / budget : 0;

    const rules = await pool.query<{
      id: number;
      rule_type: string;
      threshold: string;
    }>(
      `SELECT id, rule_type, threshold::text FROM alert_rules WHERE campaign_id = $1 AND enabled = TRUE`,
      [c.id]
    );

    for (const rule of rules.rows) {
      const th = Number(rule.threshold);
      let triggered = false;
      let message = "";

      if (rule.rule_type === "ctr_min" && ctr < th) {
        triggered = true;
        message = `CTR ${(ctr * 100).toFixed(2)}% dropped below ${(th * 100).toFixed(2)}%`;
      }
      if (rule.rule_type === "spend_pct_max" && spendPct > th) {
        triggered = true;
        message = `Spend ${(spendPct * 100).toFixed(1)}% of budget exceeded ${(th * 100).toFixed(0)}% threshold`;
      }

      if (!triggered) continue;

      const recent = await pool.query(
        `SELECT id FROM alerts WHERE campaign_id = $1 AND message = $2
         AND created_at > NOW() - INTERVAL '1 hour' LIMIT 1`,
        [c.id, message]
      );
      if (recent.rowCount && recent.rowCount > 0) continue;

      const ins = await pool.query<{ id: string }>(
        `INSERT INTO alerts (campaign_id, rule_id, alert_type, message)
         VALUES ($1, $2, $3, $4) RETURNING id::text`,
        [c.id, rule.id, rule.rule_type, message]
      );

      io.emit("alert", {
        id: ins.rows[0].id,
        campaignId: c.id,
        alertType: rule.rule_type,
        message,
        createdAt: new Date().toISOString(),
      });
    }
  }
}
