-- Full Stack Assessment — PostgreSQL schema (Tasks 2.1, 2.3)
-- Run: psql $DATABASE_URL -f database/schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(500) NOT NULL,
  client VARCHAR(500) NOT NULL,
  status VARCHAR(50) NOT NULL CHECK (status IN ('active', 'paused', 'completed', 'draft')),
  budget NUMERIC(14, 2) NOT NULL CHECK (budget >= 0),
  spend NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (spend >= 0),
  impressions BIGINT NOT NULL DEFAULT 0 CHECK (impressions >= 0),
  clicks BIGINT NOT NULL DEFAULT 0 CHECK (clicks >= 0),
  conversions BIGINT NOT NULL DEFAULT 0 CHECK (conversions >= 0),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_campaigns_client ON campaigns (client);
CREATE INDEX idx_campaigns_status ON campaigns (status);
CREATE INDEX idx_campaigns_deleted ON campaigns (deleted_at) WHERE deleted_at IS NULL;

-- Daily metrics for trends (optional; dashboard can use JSON for mock)
CREATE TABLE campaign_daily_metrics (
  id BIGSERIAL PRIMARY KEY,
  campaign_id UUID NOT NULL REFERENCES campaigns (id) ON DELETE CASCADE,
  metric_date DATE NOT NULL,
  impressions BIGINT NOT NULL DEFAULT 0,
  clicks BIGINT NOT NULL DEFAULT 0,
  UNIQUE (campaign_id, metric_date)
);

CREATE INDEX idx_daily_campaign_date ON campaign_daily_metrics (campaign_id, metric_date);

-- Alert rules: e.g. CTR below threshold, spend above % of budget
CREATE TABLE alert_rules (
  id SERIAL PRIMARY KEY,
  campaign_id UUID NOT NULL REFERENCES campaigns (id) ON DELETE CASCADE,
  rule_type VARCHAR(50) NOT NULL CHECK (rule_type IN ('ctr_min', 'spend_pct_max')),
  threshold NUMERIC(14, 6) NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES campaigns (id) ON DELETE CASCADE,
  rule_id INT REFERENCES alert_rules (id) ON DELETE SET NULL,
  alert_type VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alerts_campaign ON alerts (campaign_id);
CREATE INDEX idx_alerts_unread ON alerts (read_at) WHERE read_at IS NULL;

-- Demo user seeded by campaign-api on first boot (see apps/campaign-api/src/seed.ts)
