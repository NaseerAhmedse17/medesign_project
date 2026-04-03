-- Q3 — Top 5 campaigns by ROAS per client (last 30 days)
-- Assumes: campaign performance lives in `campaigns` with spend & conversions; ROAS proxy = (conversions * 100) / NULLIF(spend, 0)
-- Only non-deleted rows; "last 30 days" tied to `updated_at` activity (adjust to your fact table if you store daily revenue).

WITH ranked AS (
  SELECT
    c.client,
    c.id AS campaign_id,
    c.name AS campaign_name,
    CASE
      WHEN c.spend > 0 THEN (c.conversions::numeric * 100) / c.spend
      ELSE 0
    END AS roas_proxy,
    ROW_NUMBER() OVER (
      PARTITION BY c.client
      ORDER BY
        CASE WHEN c.spend > 0 THEN (c.conversions::numeric * 100) / c.spend ELSE 0 END DESC
    ) AS rn
  FROM campaigns c
  WHERE c.deleted_at IS NULL
    AND c.updated_at >= NOW() - INTERVAL '30 days'
)
SELECT client, campaign_id, campaign_name, roas_proxy
FROM ranked
WHERE rn <= 5
ORDER BY client, rn;
