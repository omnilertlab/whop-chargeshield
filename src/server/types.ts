// Shared server-side types for ChargeShield (D1 rows + API shapes).
// Keep in sync with migrations/0001_initial.sql and the resolved API
// contract in src/client/lib/api.ts.
//
// MONEY UNITS: every amount the API sends the client is in CENTS.
// Whop's Dispute.amount / Dispute.fee arrive as WHOLE currency units and
// the server multiplies by 100 before returning them.

import type { Plan } from "../shared/tiers";

export type { Plan };

export interface CompanyRow {
  id: string;
  slug: string;
  title: string;
  plan: Plan;
  installed_at: string;
  uninstalled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExperienceRow {
  id: string;
  company_id: string;
  title: string | null;
  created_at: string;
}

export type WaiverStatus = "signed" | "pending";

export interface WaiverRow {
  id: string;
  company_id: string | null; // NULL until the experience is mapped (Day-0)
  experience_id: string;
  user_id: string;
  member_display: string;
  member_email: string;
  membership_id: string | null;
  policy_version: string;
  policy_hash: string;
  status: WaiverStatus;
  accepted_at: string | null;
  created_at: string;
}

export type AccessEventType = "gate_view" | "gate_accept" | "page_view" | "content_access";

export interface AccessEventRow {
  id: string;
  company_id: string | null; // NULL until the experience is mapped (Day-0)
  experience_id: string;
  user_id: string;
  type: AccessEventType;
  at: string;
  created_at: string;
}

export type DisputeStatus =
  | "needs_response"
  | "warning_needs_response"
  | "under_review"
  | "warning_under_review"
  | "generating_response"
  | "won"
  | "lost"
  | "prevented"
  | "warning_closed";

export type DisputeReason =
  | "fraudulent"
  | "unrecognized"
  | "declined_authorization"
  | "product_not_received"
  | "product_unacceptable"
  | "subscription_canceled"
  | "credit_not_processed"
  | "duplicate"
  | "processing_error"
  | "documentation_request"
  | "bank_cannot_process"
  | "other";

export interface DisputeRow {
  id: string;
  company_id: string;
  buyer_user_id: string | null;
  buyer_name: string | null;
  buyer_email: string | null;
  amount_cents: number;
  currency: string;
  fee_cents: number;
  reason: string | null;
  reason_code: string | null;
  status: DisputeStatus;
  evidence_due_at: string | null;
  evidence_editable: number; // 1 | 0
  evidence_locked_reason: string | null;
  evidence_submitted_at: string | null;
  acceptable: number; // 1 | 0
  payment_id: string | null;
  product_id: string | null;
  variant_id: string | null;
  evidence_json: string | null; // staged DisputeEvidence (JSON)
  created_at: string;
  updated_at: string;
  raw_json: string | null; // last Whop payload, for audit/debug
}

export type DisputeAlertType = "early_fraud_warning" | "dispute" | "dispute_rdr" | "fraud";
export type DisputeAlertSource = "ethoca" | "cdrn" | "rdr";

export interface DisputeAlertRow {
  id: string;
  company_id: string;
  type: DisputeAlertType;
  source: DisputeAlertSource | null;
  reason: string | null;
  amount_cents: number;
  currency: string;
  card_brand: string | null;
  fee_cents: number | null;
  auto_refunded: number; // 1 | 0
  payment_id: string | null;
  product_id: string | null;
  reported_at: string | null;
  transaction_at: string | null;
  created_at: string;
}

/** Seller-configured dispute alert destinations + prefs (migration 0001). */
export interface AlertSettingsRow {
  company_id: string;
  discord_webhook_url: string | null;
  telegram_enabled: number; // 1 | 0 — seller wants Telegram alerts (operator bot)
  prefs_json: string; // AlertPrefs JSON
  created_at: string;
  updated_at: string;
}

/** alert_prefs (contract resolution #6). Deadline alerts are
 * EVENT-DRIVEN ONLY: instant Discord/Telegram alerts fire on the
 * dispute_alert.created / dispute.created webhooks, and the dashboard
 * shows live countdowns to evidence_due_at. There is NO scheduled
 * deadline reminder: zero Cloudflare Cron Triggers are allowed for
 * this app, so no reminder can ever fire on a schedule. A
 * `deadline_reminder_hours` field was removed (QA D-1, 6 Dec 2026)
 * rather than promise reminders that cannot exist; stored prefs_json
 * rows that still carry the old field are tolerated and dropped on
 * parse/save. Defaults: dispute alerts on, dispute-created on. */
export interface AlertPrefs {
  dispute_alerts_enabled: boolean;
  dispute_created_enabled: boolean;
}

export const DEFAULT_ALERT_PREFS: AlertPrefs = {
  dispute_alerts_enabled: true,
  dispute_created_enabled: true,
};

export interface EntitlementRow {
  company_id: string;
  plan: Plan;
  checkout_configuration_id: string | null;
  receipt_id: string | null;
  current_period_end: string | null;
  updated_at: string;
}

export interface WebhookReceiptRow {
  webhook_id: string;
  event_type: string;
  account_id: string | null;
  received_at: string;
}

/** Stageable evidence fields (Whop DisputeEvidence, validation doc §2).
 * Attachment fields are server-stored references (URL or file id) — the
 * client sends strings. */
export interface DisputeEvidence {
  customer_name?: string | null;
  customer_email_address?: string | null;
  product_description?: string | null;
  service_date?: string | null;
  billing_address?: string | null;
  cancellation_policy_attachment?: string | null;
  cancellation_policy_disclosure?: string | null;
  refund_policy_attachment?: string | null;
  refund_policy_disclosure?: string | null;
  refund_refusal_explanation?: string | null;
  access_activity_log?: string | null;
  customer_communication_attachment?: string | null;
  uncategorized_attachment?: string | null;
  documents?: string[] | null;
  notes?: string | null;
}

/** The 15 stageable evidence keys — anything else in a stage body is dropped. */
export const EVIDENCE_KEYS: (keyof DisputeEvidence)[] = [
  "customer_name",
  "customer_email_address",
  "product_description",
  "service_date",
  "billing_address",
  "cancellation_policy_attachment",
  "cancellation_policy_disclosure",
  "refund_policy_attachment",
  "refund_policy_disclosure",
  "refund_refusal_explanation",
  "access_activity_log",
  "customer_communication_attachment",
  "uncategorized_attachment",
  "documents",
  "notes",
];

export interface CheckoutResult {
  checkout_configuration_id: string;
  plan_id: string;
}

/** Authenticated requester, derived ONLY from the verified JWT `sub`. */
export interface AuthedUser {
  userId: string;
}
