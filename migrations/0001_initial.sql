-- ChargeShield D1 schema — 0001_initial.sql
-- Engineered for ultra-low write volume and <5ms reads. All lookups hit an index.
-- No KV anywhere. 0 KV writes on public reads.
--
-- FK lesson (PulseKeep): a row with a fake company_id is silently dropped by
-- the FK — keep test/debug rows FK-clean (seed the company first).
-- Day-0 rows (waivers, access_events) carry company_id NULL until the
-- experience is mapped; attachDay0Rows fills it in on the first member webhook.

CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,              -- biz_... account id (Whop)
  slug TEXT NOT NULL UNIQUE,        -- e.g. "omnilert-lab"
  title TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free','pro','scale')),
  installed_at TEXT NOT NULL,
  uninstalled_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_companies_slug ON companies(slug);

CREATE TABLE IF NOT EXISTS experiences (
  id TEXT PRIMARY KEY,              -- exp_...
  company_id TEXT NOT NULL REFERENCES companies(id),
  title TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_experiences_company ON experiences(company_id);

-- Signed waiver gate. company_id is NULL while the experience is unmapped
-- (Day-0); the waiver is keyed by experience_id + user_id until then.
CREATE TABLE IF NOT EXISTS waivers (
  id TEXT PRIMARY KEY,              -- wv_...
  company_id TEXT REFERENCES companies(id),
  experience_id TEXT NOT NULL,      -- exp_...
  user_id TEXT NOT NULL,            -- Whop user id (sub from verified JWT)
  member_display TEXT NOT NULL,
  member_email TEXT NOT NULL DEFAULT '',
  membership_id TEXT,
  policy_version TEXT NOT NULL,
  policy_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'signed' CHECK (status IN ('signed','pending')),
  accepted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_waivers_company ON waivers(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_waivers_experience_user ON waivers(experience_id, user_id, created_at DESC);

-- Access-activity proof log. Types: gate_view | gate_accept | page_view | content_access.
CREATE TABLE IF NOT EXISTS access_events (
  id TEXT PRIMARY KEY,              -- ae_...
  company_id TEXT REFERENCES companies(id),
  experience_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('gate_view','gate_accept','page_view','content_access')),
  at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_access_company_user ON access_events(company_id, user_id, at ASC);
CREATE INDEX IF NOT EXISTS idx_access_experience_user ON access_events(experience_id, user_id, at ASC);

-- Disputes synced from Whop (webhooks + API). Money in CENTS (Whop whole units ×100).
CREATE TABLE IF NOT EXISTS disputes (
  id TEXT PRIMARY KEY,              -- dspt_...
  company_id TEXT NOT NULL REFERENCES companies(id),
  buyer_user_id TEXT,
  buyer_name TEXT,
  buyer_email TEXT,
  amount_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'usd',
  fee_cents INTEGER NOT NULL DEFAULT 0,
  reason TEXT,
  reason_code TEXT,
  status TEXT NOT NULL DEFAULT 'needs_response',
  evidence_due_at TEXT,
  evidence_editable INTEGER NOT NULL DEFAULT 1,
  evidence_locked_reason TEXT,
  evidence_submitted_at TEXT,
  acceptable INTEGER NOT NULL DEFAULT 0,
  payment_id TEXT,
  product_id TEXT,
  variant_id TEXT,
  evidence_json TEXT,               -- staged DisputeEvidence (JSON), survives webhook upserts
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  raw_json TEXT                     -- last Whop payload, for audit/debug
);
CREATE INDEX IF NOT EXISTS idx_disputes_company_status ON disputes(company_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_disputes_buyer ON disputes(company_id, buyer_user_id);

-- Early-warning dispute alerts (dispute_alert.created webhook).
CREATE TABLE IF NOT EXISTS dispute_alerts (
  id TEXT PRIMARY KEY,              -- dspa_...
  company_id TEXT NOT NULL REFERENCES companies(id),
  type TEXT NOT NULL,               -- early_fraud_warning | dispute | dispute_rdr | fraud
  source TEXT,                      -- ethoca | cdrn | rdr
  reason TEXT,
  amount_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'usd',
  card_brand TEXT,
  fee_cents INTEGER,
  auto_refunded INTEGER NOT NULL DEFAULT 0,
  payment_id TEXT,
  product_id TEXT,
  reported_at TEXT,
  transaction_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_alerts_company ON dispute_alerts(company_id, created_at DESC);

-- Seller-configured alert destinations + prefs. The Discord webhook URL is
-- stored as entered and NEVER returned in full (GET reports only
-- discord_webhook_set). prefs_json is AlertPrefs JSON.
CREATE TABLE IF NOT EXISTS alert_settings (
  company_id TEXT PRIMARY KEY REFERENCES companies(id),
  discord_webhook_url TEXT,
  telegram_enabled INTEGER NOT NULL DEFAULT 1,
  prefs_json TEXT NOT NULL DEFAULT '{"dispute_alerts_enabled":true,"dispute_created_enabled":true,"deadline_reminder_hours":[72,24,6]}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Checkout fulfillment (payment.succeeded webhook, metadata.plan).
CREATE TABLE IF NOT EXISTS entitlements (
  company_id TEXT PRIMARY KEY REFERENCES companies(id),
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free','pro','scale')),
  checkout_configuration_id TEXT,
  receipt_id TEXT,
  current_period_end TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Free tier: 1 sample packet preview per company (Pro/Scale unlimited).
CREATE TABLE IF NOT EXISTS packet_usage (
  company_id TEXT PRIMARY KEY REFERENCES companies(id),
  packets_generated INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS webhook_receipts (
  webhook_id TEXT PRIMARY KEY,      -- msg_... ; idempotency dedupe key
  event_type TEXT NOT NULL,
  account_id TEXT,
  received_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_receipts_type ON webhook_receipts(event_type, received_at DESC);
