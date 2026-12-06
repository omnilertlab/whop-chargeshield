-- ChargeShield D1 schema — 0002_drop_unused_indexes.sql
-- Quota-guard audit (6 Dec 2026, v2.2 Stage 6): every D1 index multiplies
-- the writes of each insert, so indexes no query uses are dropped.
-- Dropped (verified: no server query filters on these columns):
--   idx_experiences_company — experiences are only ever fetched by id (PK).
--   idx_disputes_buyer      — buyer matching is done in JS over the
--                             company waivers list; no dispute query
--                             filters by buyer_user_id.
--   idx_receipts_type       — webhook_receipts is only ever written
--                             (INSERT OR IGNORE by PK); it is never read.
-- Kept (each serves a live query): idx_companies_slug,
-- idx_waivers_company, idx_waivers_experience_user,
-- idx_access_company_user, idx_access_experience_user,
-- idx_disputes_company_status, idx_alerts_company.

DROP INDEX IF EXISTS idx_experiences_company;
DROP INDEX IF EXISTS idx_disputes_buyer;
DROP INDEX IF EXISTS idx_receipts_type;
