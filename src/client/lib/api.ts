/**
 * Typed fetch wrapper for the ChargeShield API (resolved contract).
 *
 * Same-origin fetch only: the Whop iframe attaches `x-whop-user-token`
 * automatically. Never fetch the Whop API from the browser, never put a
 * Whop API key in client code. No data is ever invented here: every
 * function returns exactly what the server returned.
 *
 * MONEY UNITS (contract gap #1): ALL money the API sends is in CENTS
 * (protected_revenue_cents, dispute amounts, fees). Tier `price` fields
 * in src/shared/tiers.ts are whole USD/mo display prices only.
 */
import type { Plan } from "../../shared/tiers";
import type { DisputeAlertSource, DisputeAlertType, DisputeReason, DisputeStatus } from "./disputes";

export type { Plan };

export const SUPPORT_EMAIL = "hi@omnilert.tech";
export const PULSEKEEP_URL = "https://pulsekeep.yazduniaca.workers.dev";
export const PULSEKEEP_SUITE_LINE = "Activate members & collect verified wins with PulseKeep";

/** Real, contract-stated fees: the only fee numbers ever shown. */
export const DISPUTE_FEE_TEXT = "$15/dispute fee";
export const EARLY_ALERT_FEE_TEXT = "$29/early-alert fee";
export const DISPUTE_RATE_THRESHOLD_TEXT = "1% dispute-rate threshold";

/* ------------------------------------------------------------------ types */

export interface AccessEvent {
  id: string;
  type: string;
  at: string;
}

export interface Waiver {
  id: string;
  user_id: string;
  member_display: string;
  member_email: string;
  membership_id: string;
  experience_id: string;
  company_id: string;
  policy_version: string;
  policy_hash: string;
  status: "signed" | "pending";
  accepted_at: string | null;
  created_at: string;
}

export interface ExperienceResponse {
  day0: boolean;
  company_id: string | null;
  company_title: string | null;
  /** Informational only: never gate Experience UI on it (contract gap #8:
   * Whop returns "customer" for experience resources even for the owner). */
  is_admin?: boolean;
  policy: { version: string; hash: string; title: string; text: string };
  waiver: {
    status: "signed" | "pending";
    accepted_at: string | null;
    policy_version: string;
    membership_id: string;
  } | null;
  access_events: AccessEvent[];
  stats: { waivers_signed: number; protected_revenue_cents: number };
}

export interface DisputeBuyer {
  user_id?: string | null;
  member_id?: string | null;
  name?: string | null;
  username?: string | null;
  email?: string | null;
}

export interface DisputePayment {
  id?: string | null;
  amount?: number | null;
  /** Contract lists "card brand/last4" without exact field names; the
   * client reads card_brand/card_last4 first and falls back to
   * brand/last4 (see getCardLabel). Flagged in DESIGN_NOTES.md. */
  card_brand?: string | null;
  card_last4?: string | null;
  brand?: string | null;
  last4?: string | null;
  processor?: string | null;
}

export function getCardLabel(payment: DisputePayment | null | undefined): string | null {
  if (!payment) return null;
  const brand = payment.card_brand ?? payment.brand;
  const last4 = payment.card_last4 ?? payment.last4;
  if (brand && last4) return `${brand} •• ${last4}`;
  if (brand) return brand;
  if (last4) return `•• ${last4}`;
  return null;
}

export interface Dispute {
  id: string;
  status: DisputeStatus;
  amount: number; // cents
  currency: string;
  fee: number; // cents
  reason: DisputeReason;
  reason_code?: string | null;
  evidence_due_at: string | null;
  evidence_editable?: boolean;
  acceptable?: boolean;
  buyer?: DisputeBuyer | null;
  payment?: DisputePayment | null;
  product_id?: string | null;
  variant_id?: string | null;
  created_at: string;
  updated_at: string;
  account_id?: string | null;
}

export interface DisputeAlert {
  id: string;
  type: DisputeAlertType;
  source: DisputeAlertSource;
  reason?: string | null;
  amount: number; // cents
  currency: string;
  card_brand?: string | null;
  fee?: number | null; // cents
  auto_refunded?: boolean;
  payment_id?: string | null;
  product_id?: string | null;
  reported_at: string;
  transaction_at?: string | null;
  account_id?: string | null;
}

export interface DashboardSettings {
  discord_webhook_set: boolean;
  telegram_enabled: boolean;
  /** Stored alert prefs: always present (server applies defaults). */
  alert_prefs: AlertPrefs;
}

export interface DashboardResponse {
  company: { id: string; title: string };
  protected_revenue_cents: number;
  /** 0–1 fraction, null when no resolved disputes (contract gap #2). */
  dispute_win_rate: number | null;
  /** Resolved-dispute counts over ALL disputes (not just open_disputes). */
  disputes_won: number;
  disputes_lost: number;
  disputes_prevented: number;
  open_disputes: Dispute[];
  alerts: DisputeAlert[];
  waivers: Waiver[];
  waivers_total: number;
  settings: DashboardSettings;
  plan: Plan;
}

export interface WaiversListResponse {
  waivers: Waiver[];
  next_cursor: string | null;
  total: number;
}

/** alert_prefs (contract gap #6). Deadline alerts are event-driven
 * only (QA D-1): instant alerts on dispute_alert.created /
 * dispute.created plus live dashboard countdowns. There is no
 * scheduled reminder and no deadline_reminder_hours field. */
export interface AlertPrefs {
  dispute_alerts_enabled: boolean;
  dispute_created_enabled: boolean;
}

/** Stageable evidence fields (contract gap #5). Attachments are
 * server-stored references (URL or id): the client sends strings. */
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

export interface DisputeDetailResponse {
  dispute: Dispute;
  /** Server-stored staged evidence, when present. */
  evidence?: Partial<DisputeEvidence> | null;
  waiver?: Waiver | null;
}

export interface PacketResponse {
  dispute: Dispute;
  waiver: Waiver | null;
  access_events: AccessEvent[];
  billing: Record<string, unknown>;
  terms: { title?: string; text?: string; version?: string };
  policy: { version?: string; hash?: string; title?: string; text?: string };
}

export interface CheckoutResponse {
  checkout_configuration_id: string;
  plan_id: string;
}

/* -------------------------------------------------------------- fetching */

export class ApiError extends Error {
  status: number;
  code: string;
  upgrade?: string;

  constructor(status: number, code: string, message: string, upgrade?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.upgrade = upgrade;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
      ...init,
    });
  } catch {
    throw new ApiError(0, "network_error", "Could not reach ChargeShield. Check your connection and try again.");
  }

  if (res.ok) {
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  let code = "unknown_error";
  let message = `Request failed (${res.status}).`;
  let upgrade: string | undefined;
  try {
    const body = (await res.json()) as { error?: string; message?: string; upgrade?: string };
    if (body.error) code = body.error;
    if (body.message) message = body.message;
    if (body.upgrade) upgrade = body.upgrade;
  } catch {
    // Keep the status-based fallback below.
  }

  if (res.status === 401) {
    code = "unauthorized";
    message = "Sign in via Whop to use ChargeShield.";
  } else if (res.status === 402) {
    code = "tier_limit";
    message = message === `Request failed (${res.status}).` ? "This is above your current plan." : message;
  } else if (res.status === 403) {
    code = "forbidden";
    message = "You do not have access to this. If you just joined, ask the seller to check your membership.";
  } else if (res.status === 503) {
    // A 503 is not always "not configured": a transient Whop access-check
    // failure (access_check_unavailable) must read as a retry, not as a
    // broken app. The dashboard showed the wrong message twice in E2E.
    message =
      code === "billing_not_configured"
        ? `Checkout is not configured for this app yet. Contact support at ${SUPPORT_EMAIL}.`
        : code === "access_check_unavailable"
          ? "Whop could not verify access just now. Try again in a moment."
          : `ChargeShield is not configured yet. Contact support at ${SUPPORT_EMAIL}.`;
  }
  throw new ApiError(res.status, code, message, upgrade);
}

export const api = {
  getExperience: (experienceId: string) =>
    apiFetch<ExperienceResponse>(`/api/experience/${encodeURIComponent(experienceId)}`),

  /** POST waiver returns {ok, waiver}: the signed waiver row. */
  postWaiver: (experienceId: string, policyVersion: string) =>
    apiFetch<{ ok: boolean; waiver?: Waiver | null }>(
      `/api/experience/${encodeURIComponent(experienceId)}/waiver`,
      { method: "POST", body: JSON.stringify({ accept: true, policy_version: policyVersion }) },
    ),

  /** Log an access event (contract gap #7). Fire-and-forget safe: the
   * caller may ignore failures: logging must never block the member. */
  postAccess: (experienceId: string, type: "gate_view" | "gate_accept" | "page_view" | "content_access") =>
    apiFetch<{ ok: boolean }>(`/api/experience/${encodeURIComponent(experienceId)}/access`, {
      method: "POST",
      body: JSON.stringify({ type }),
    }),

  getDashboard: (companyId: string) =>
    apiFetch<DashboardResponse>(`/api/dashboard/${encodeURIComponent(companyId)}`),

  getWaivers: (companyId: string, opts?: { search?: string; limit?: number; cursor?: string }) => {
    const qs = new URLSearchParams();
    if (opts?.search) qs.set("search", opts.search);
    if (opts?.limit) qs.set("limit", String(opts.limit));
    if (opts?.cursor) qs.set("cursor", opts.cursor);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<WaiversListResponse>(`/api/dashboard/${encodeURIComponent(companyId)}/waivers${suffix}`);
  },

  /** CSV export: Scale only (server-enforced, 402 when gated). */
  exportWaiversCsv: async (companyId: string, search?: string): Promise<Blob> => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : "";
    const res = await fetch(`/api/dashboard/${encodeURIComponent(companyId)}/waivers.csv${qs}`, {
      credentials: "same-origin",
    });
    if (!res.ok) {
      let code = "unknown_error";
      let upgrade: string | undefined;
      try {
        const body = (await res.json()) as { error?: string; upgrade?: string };
        if (body.error) code = body.error;
        if (body.upgrade) upgrade = body.upgrade;
      } catch {
        // fall through
      }
      throw new ApiError(
        res.status,
        code,
        res.status === 402 ? "CSV export is a Scale feature." : `Export failed (${res.status}).`,
        upgrade,
      );
    }
    return res.blob();
  },

  getDispute: (companyId: string, disputeId: string) =>
    apiFetch<DisputeDetailResponse>(
      `/api/dashboard/${encodeURIComponent(companyId)}/disputes/${encodeURIComponent(disputeId)}`,
    ),

  /** Stage / submit / accept all return {ok:true, dispute} (contract gap #5). */
  stageEvidence: (companyId: string, disputeId: string, evidence: Partial<DisputeEvidence>) =>
    apiFetch<{ ok: boolean; dispute: Dispute }>(
      `/api/dashboard/${encodeURIComponent(companyId)}/disputes/${encodeURIComponent(disputeId)}/stage`,
      { method: "POST", body: JSON.stringify({ evidence }) },
    ),
  submitDispute: (companyId: string, disputeId: string) =>
    apiFetch<{ ok: boolean; dispute: Dispute }>(
      `/api/dashboard/${encodeURIComponent(companyId)}/disputes/${encodeURIComponent(disputeId)}/submit`,
      { method: "POST" },
    ),
  acceptDispute: (companyId: string, disputeId: string) =>
    apiFetch<{ ok: boolean; dispute: Dispute }>(
      `/api/dashboard/${encodeURIComponent(companyId)}/disputes/${encodeURIComponent(disputeId)}/accept`,
      { method: "POST" },
    ),

  /** Upload extra evidence documents (multipart, QA D-3 route).
   * Pro/Scale-gated server-side; returns {ok:true, dispute}. */
  uploadEvidence: async (companyId: string, disputeId: string, files: File[]): Promise<{ ok: boolean; dispute: Dispute }> => {
    const form = new FormData();
    for (const f of files) form.append("documents", f);
    const res = await fetch(
      `/api/dashboard/${encodeURIComponent(companyId)}/disputes/${encodeURIComponent(disputeId)}/upload_evidence`,
      { method: "POST", credentials: "same-origin", body: form },
    );
    if (!res.ok) {
      let code = "unknown_error";
      let message = `Upload failed (${res.status}).`;
      try {
        const body = (await res.json()) as { error?: string; message?: string };
        if (body.error) code = body.error;
        if (body.message) message = body.message;
      } catch {
        // Keep the status-based fallback.
      }
      throw new ApiError(res.status, code, message);
    }
    return (await res.json()) as { ok: boolean; dispute: Dispute };
  },

  getPacket: (companyId: string, disputeId: string) =>
    apiFetch<PacketResponse>(
      `/api/dashboard/${encodeURIComponent(companyId)}/disputes/${encodeURIComponent(disputeId)}/packet`,
    ),

  /** Printable HTML packet: the server renders it; the client opens it
   * in a new tab for printing (contract gap #4, ?format=html). */
  packetHtmlUrl: (companyId: string, disputeId: string) =>
    `/api/dashboard/${encodeURIComponent(companyId)}/disputes/${encodeURIComponent(disputeId)}/packet?format=html`,

  saveSettings: (companyId: string, body: { discord_webhook_url?: string | null; alert_prefs?: AlertPrefs }) =>
    apiFetch<{ ok: boolean; settings?: DashboardSettings }>(
      `/api/dashboard/${encodeURIComponent(companyId)}/settings`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  /** Checkout follows the PulseKeep shape (POST /api/checkout
   * {plan, company_id, billing?} → {checkout_configuration_id, plan_id}).
   * billing "annual" charges the yearly price (Pro $390 / Scale $990);
   * omitted or "monthly" charges monthly. The modal degrades to a support
   * message if the endpoint is absent. */
  createCheckout: (plan: "pro" | "scale", companyId: string, billing?: "monthly" | "annual") =>
    apiFetch<CheckoutResponse>("/api/checkout", {
      method: "POST",
      body: JSON.stringify({ plan, company_id: companyId, ...(billing ? { billing } : {}) }),
    }),
};

/* ------------------------------------------------------------- formatting */

/** Format an amount in cents. Never invents a currency: defaults to USD. */
export function formatMoney(cents: number | null | undefined, currency = "usd"): string {
  if (cents === null || cents === undefined) return "n/a";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
    }).format(cents / 100);
  } catch {
    return `$${(cents / 100).toFixed(2)}`;
  }
}

export function formatCount(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "n/a";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "n/a";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export type CountdownTone = "neutral" | "amber" | "rose" | "none";

export interface CountdownParts {
  /** Human label, e.g. "2d 4h left", "3h 12m left", "Overdue by 1d 2h". */
  label: string;
  tone: CountdownTone;
  /** True once the deadline has passed. */
  overdue: boolean;
  /** True when the server reported no deadline at all. */
  noDeadline: boolean;
}

/**
 * Countdown to evidence_due_at. Thresholds (locked plan):
 * >48h neutral, 24–48h amber, <24h rose, overdue rose,
 * null → "No deadline reported".
 */
export function formatCountdown(dueAt: string | null | undefined, nowMs = Date.now()): CountdownParts {
  if (!dueAt) return { label: "No deadline reported", tone: "none", overdue: false, noDeadline: true };
  const due = new Date(dueAt).getTime();
  if (Number.isNaN(due)) return { label: "No deadline reported", tone: "none", overdue: false, noDeadline: true };
  const diffMs = due - nowMs;
  const absMs = Math.abs(diffMs);
  const days = Math.floor(absMs / 86_400_000);
  const hours = Math.floor((absMs % 86_400_000) / 3_600_000);
  const minutes = Math.floor((absMs % 3_600_000) / 60_000);
  const seconds = Math.floor((absMs % 60_000) / 1000);
  const span =
    days > 0 ? `${days}d ${hours}h` : hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m ${seconds}s`;
  if (diffMs < 0) {
    return { label: `Overdue by ${span}`, tone: "rose", overdue: true, noDeadline: false };
  }
  const tone: CountdownTone = diffMs > 48 * 3_600_000 ? "neutral" : diffMs > 24 * 3_600_000 ? "amber" : "rose";
  return { label: `${span} left`, tone, overdue: false, noDeadline: false };
}

/** Short policy-hash display, e.g. "a1b2c3d4…". */
export function shortHash(hash: string | null | undefined): string {
  if (!hash) return "n/a";
  return hash.length > 8 ? `${hash.slice(0, 8)}…` : hash;
}
