// Whop Disputes API client (Current API v1, validation doc §2).
// Endpoints: GET /disputes, GET /disputes/{id}, PATCH /disputes/{id}
// (stage evidence, idempotent), POST /disputes/{id}/submit,
// POST /disputes/{id}/accept, POST /disputes/{id}/upload_evidence
// (≤10 docs, 10 MB each, 25 MB total; pdf/json/jpeg/png/webp),
// GET /dispute_alerts, GET /dispute_alerts/{id}.
// Bearer App API key + Api-Version-Date 2026-12-04-3.
//
// MONEY: Whop returns amount/fee as WHOLE currency units; every
// normalized value the server returns is in CENTS (×100).

import { WHOP_API_VERSION_DATE, type Env } from "./env";
import type { DisputeEvidence, DisputeReason, DisputeStatus } from "./types";

export class WhopApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "WhopApiError";
    this.status = status;
  }
}

export class WhopNotConfigured extends Error {
  constructor(message = "WHOP_API_KEY is not configured") {
    super(message);
    this.name = "WhopNotConfigured";
  }
}

export type FetchFn = typeof fetch;

export interface DisputeBuyer {
  user_id?: string | null;
  member_id?: string | null;
  name?: string | null;
  username?: string | null;
  email?: string | null;
}

export interface DisputePayment {
  id?: string | null;
  amount?: number | null; // cents (normalized)
  card_brand?: string | null;
  card_last4?: string | null;
  processor?: string | null;
}

/** Client-facing Dispute — all money in cents (contract resolution #1). */
export interface Dispute {
  id: string;
  status: DisputeStatus;
  amount: number; // cents
  currency: string;
  fee: number; // cents
  reason: DisputeReason | null;
  reason_code: string | null;
  evidence_due_at: string | null;
  evidence_editable: boolean;
  evidence_locked_reason: string | null;
  evidence_submitted_at: string | null;
  acceptable: boolean;
  buyer: DisputeBuyer | null;
  payment: DisputePayment | null;
  product_id: string | null;
  variant_id: string | null;
  created_at: string;
  updated_at: string;
  account_id: string | null;
}

export interface DisputeAlert {
  id: string;
  type: string;
  source: string | null;
  reason: string | null;
  amount: number; // cents
  currency: string;
  card_brand: string | null;
  fee: number | null; // cents
  auto_refunded: boolean;
  payment_id: string | null;
  product_id: string | null;
  reported_at: string | null;
  transaction_at: string | null;
  account_id: string | null;
}

const DISPUTE_STATUSES: DisputeStatus[] = [
  "needs_response",
  "warning_needs_response",
  "under_review",
  "warning_under_review",
  "generating_response",
  "won",
  "lost",
  "prevented",
  "warning_closed",
];

const DISPUTE_REASONS: DisputeReason[] = [
  "fraudulent",
  "unrecognized",
  "declined_authorization",
  "product_not_received",
  "product_unacceptable",
  "subscription_canceled",
  "credit_not_processed",
  "duplicate",
  "processing_error",
  "documentation_request",
  "bank_cannot_process",
  "other",
];

/** Terminal statuses — a dispute in one of these is decided. */
export const TERMINAL_STATUSES: DisputeStatus[] = ["won", "lost", "prevented", "warning_closed"];
/** Open statuses — the dashboard's open_disputes list. */
export const OPEN_STATUSES: DisputeStatus[] = [
  "needs_response",
  "warning_needs_response",
  "under_review",
  "warning_under_review",
  "generating_response",
];

export function isTerminalStatus(status: string | null | undefined): boolean {
  return status !== null && status !== undefined && (TERMINAL_STATUSES as string[]).includes(status);
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asBool(value: unknown): boolean {
  return value === true;
}

/** Whop whole units → cents. Non-numeric / missing → 0. */
export function wholeToCents(value: unknown): number {
  const n = asNumber(value);
  return n === null ? 0 : Math.round(n * 100);
}

function normalizeBuyer(raw: unknown): DisputeBuyer | null {
  const b = asRecord(raw);
  if (Object.keys(b).length === 0) return null;
  return {
    user_id: asString(b.user_id),
    member_id: asString(b.member_id),
    name: asString(b.name),
    username: asString(b.username),
    email: asString(b.email),
  };
}

function normalizePayment(raw: unknown): DisputePayment | null {
  const p = asRecord(raw);
  if (Object.keys(p).length === 0) return null;
  return {
    id: asString(p.id),
    amount: asNumber(p.amount) === null ? null : wholeToCents(p.amount),
    // Card field names standardized: card_brand + card_last4 (contract
    // resolution (d); accept brand/last4 spellings defensively).
    card_brand: asString(p.card_brand) ?? asString(p.brand),
    card_last4: asString(p.card_last4) ?? asString(p.last4),
    processor: asString(p.processor),
  };
}

/** Normalize a raw Whop Dispute payload into the client-facing shape. */
export function normalizeDispute(raw: unknown): Dispute {
  const d = asRecord(raw);
  const statusRaw = asString(d.status);
  const reasonRaw = asString(d.reason);
  return {
    id: asString(d.id) ?? "",
    status: (statusRaw !== null && (DISPUTE_STATUSES as string[]).includes(statusRaw)
      ? statusRaw
      : "needs_response") as DisputeStatus,
    amount: wholeToCents(d.amount),
    currency: (asString(d.currency) ?? "usd").toLowerCase(),
    fee: wholeToCents(d.fee),
    reason: reasonRaw !== null && (DISPUTE_REASONS as string[]).includes(reasonRaw)
      ? (reasonRaw as DisputeReason)
      : null,
    reason_code: asString(d.reason_code),
    evidence_due_at: asString(d.evidence_due_at),
    evidence_editable: asBool(d.evidence_editable),
    evidence_locked_reason: asString(d.evidence_locked_reason),
    evidence_submitted_at: asString(d.evidence_submitted_at),
    acceptable: asBool(d.acceptable),
    buyer: normalizeBuyer(d.buyer),
    payment: normalizePayment(d.payment),
    product_id: asString(d.product_id),
    variant_id: asString(d.variant_id),
    created_at: asString(d.created_at) ?? "",
    updated_at: asString(d.updated_at) ?? "",
    account_id: asString(d.account_id),
  };
}

/** Normalize a raw Whop DisputeAlert payload into the client-facing shape. */
export function normalizeDisputeAlert(raw: unknown): DisputeAlert {
  const a = asRecord(raw);
  return {
    id: asString(a.id) ?? "",
    type: asString(a.type) ?? "dispute",
    source: asString(a.source),
    reason: asString(a.reason),
    amount: wholeToCents(a.amount),
    currency: (asString(a.currency) ?? "usd").toLowerCase(),
    card_brand: asString(a.card_brand),
    fee: asNumber(a.fee) === null ? null : wholeToCents(a.fee),
    auto_refunded: asBool(a.auto_refunded),
    payment_id: asString(a.payment_id),
    product_id: asString(a.product_id),
    reported_at: asString(a.reported_at),
    transaction_at: asString(a.transaction_at),
    account_id: asString(a.account_id),
  };
}

function apiBase(env: Env): string {
  return (env.WHOP_API_BASE || "https://api.whop.com/api/v1").replace(/\/$/, "");
}

function requireApiKey(env: Env): void {
  if (!env.WHOP_API_KEY) throw new WhopNotConfigured();
}

async function whopRequest(
  env: Env,
  path: string,
  opts: { method?: string; body?: unknown; fetcher?: FetchFn },
): Promise<unknown> {
  requireApiKey(env);
  const fetcher = opts.fetcher ?? fetch;
  const init: RequestInit = {
    method: opts.method ?? "GET",
    headers: {
      Authorization: `Bearer ${env.WHOP_API_KEY as string}`,
      "Api-Version-Date": env.WHOP_API_VERSION_DATE || WHOP_API_VERSION_DATE,
    },
  };
  if (opts.body !== undefined) {
    (init.headers as Record<string, string>)["Content-Type"] = "application/json";
    init.body = JSON.stringify(opts.body);
  }
  let res: Response;
  try {
    res = await fetcher(`${apiBase(env)}${path}`, init);
  } catch {
    throw new WhopApiError(502, "Whop API request failed (network error)");
  }
  if (!res.ok) throw new WhopApiError(res.status, `Whop API request failed: HTTP ${res.status}`);
  try {
    return (await res.json()) as unknown;
  } catch {
    throw new WhopApiError(502, "Whop API returned an unexpected response");
  }
}

function asList(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  const rec = asRecord(data);
  if (Array.isArray(rec.data)) return rec.data as Record<string, unknown>[];
  return [];
}

export async function listDisputes(
  env: Env,
  opts: { accountId?: string; status?: string; fetcher?: FetchFn } = {},
): Promise<Dispute[]> {
  const qs = new URLSearchParams();
  if (opts.accountId) qs.set("account_id", opts.accountId);
  if (opts.status) qs.set("status", opts.status);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const data = await whopRequest(env, `/disputes${suffix}`, { fetcher: opts.fetcher });
  return asList(data).map(normalizeDispute);
}

export async function getDisputeFromWhop(
  env: Env,
  disputeId: string,
  fetcher: FetchFn = fetch,
): Promise<Dispute> {
  const data = await whopRequest(env, `/disputes/${encodeURIComponent(disputeId)}`, { fetcher });
  return normalizeDispute(data);
}

/** Stage evidence (idempotent PATCH). Only provided fields change. */
export async function patchDisputeEvidence(
  env: Env,
  disputeId: string,
  evidence: Partial<DisputeEvidence>,
  fetcher: FetchFn = fetch,
): Promise<Dispute> {
  const data = await whopRequest(env, `/disputes/${encodeURIComponent(disputeId)}`, {
    method: "PATCH",
    body: { evidence },
    fetcher,
  });
  return normalizeDispute(data);
}

export async function submitDisputeToWhop(
  env: Env,
  disputeId: string,
  fetcher: FetchFn = fetch,
): Promise<Dispute> {
  const data = await whopRequest(env, `/disputes/${encodeURIComponent(disputeId)}/submit`, {
    method: "POST",
    fetcher,
  });
  return normalizeDispute(data);
}

export async function acceptDisputeOnWhop(
  env: Env,
  disputeId: string,
  fetcher: FetchFn = fetch,
): Promise<Dispute> {
  const data = await whopRequest(env, `/disputes/${encodeURIComponent(disputeId)}/accept`, {
    method: "POST",
    fetcher,
  });
  return normalizeDispute(data);
}

export const UPLOAD_EVIDENCE_MAX_DOCS = 10;
export const UPLOAD_EVIDENCE_MAX_DOC_BYTES = 10 * 1024 * 1024;
export const UPLOAD_EVIDENCE_MAX_TOTAL_BYTES = 25 * 1024 * 1024;
export const UPLOAD_EVIDENCE_MIME_TYPES = [
  "application/pdf",
  "application/json",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export interface UploadEvidenceFile {
  name: string;
  type: string;
  size: number;
  /** Raw bytes (ArrayBuffer / Uint8Array). */
  bytes: ArrayBuffer | Uint8Array;
}

export class UploadEvidenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadEvidenceError";
  }
}

/** Validate the ≤10 docs / 10 MB each / 25 MB total / MIME allowlist rules. */
export function validateUploadEvidenceFiles(files: UploadEvidenceFile[]): void {
  if (files.length === 0) throw new UploadEvidenceError("At least one evidence document is required.");
  if (files.length > UPLOAD_EVIDENCE_MAX_DOCS) {
    throw new UploadEvidenceError(`At most ${UPLOAD_EVIDENCE_MAX_DOCS} evidence documents are allowed.`);
  }
  let total = 0;
  for (const f of files) {
    if (!UPLOAD_EVIDENCE_MIME_TYPES.includes(f.type)) {
      throw new UploadEvidenceError(`Unsupported evidence type: ${f.type}.`);
    }
    if (f.size > UPLOAD_EVIDENCE_MAX_DOC_BYTES) {
      throw new UploadEvidenceError(`Document ${f.name} exceeds the 10 MB limit.`);
    }
    total += f.size;
  }
  if (total > UPLOAD_EVIDENCE_MAX_TOTAL_BYTES) {
    throw new UploadEvidenceError("Evidence documents exceed the 25 MB total limit.");
  }
}

/**
 * Replace the full set of uploaded evidence documents (multipart).
 * Validates limits first; throws UploadEvidenceError (→ 400) or
 * WhopApiError / WhopNotConfigured.
 */
export async function uploadDisputeEvidence(
  env: Env,
  disputeId: string,
  files: UploadEvidenceFile[],
  fetcher: FetchFn = fetch,
): Promise<Dispute> {
  validateUploadEvidenceFiles(files);
  requireApiKey(env);
  const form = new FormData();
  for (const f of files) {
    const blob = new Blob([f.bytes as BlobPart], { type: f.type });
    form.append("documents", blob, f.name);
  }
  let res: Response;
  try {
    res = await fetcher(`${apiBase(env)}/disputes/${encodeURIComponent(disputeId)}/upload_evidence`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.WHOP_API_KEY as string}`,
        "Api-Version-Date": env.WHOP_API_VERSION_DATE || WHOP_API_VERSION_DATE,
      },
      body: form,
    });
  } catch {
    throw new WhopApiError(502, "Whop API request failed (network error)");
  }
  if (!res.ok) throw new WhopApiError(res.status, `Whop API request failed: HTTP ${res.status}`);
  try {
    return normalizeDispute(await res.json());
  } catch {
    throw new WhopApiError(502, "Whop API returned an unexpected response");
  }
}

export async function listDisputeAlerts(
  env: Env,
  opts: { accountId?: string; fetcher?: FetchFn } = {},
): Promise<DisputeAlert[]> {
  const qs = new URLSearchParams();
  if (opts.accountId) qs.set("account_id", opts.accountId);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const data = await whopRequest(env, `/dispute_alerts${suffix}`, { fetcher: opts.fetcher });
  return asList(data).map(normalizeDisputeAlert);
}

export async function getDisputeAlertFromWhop(
  env: Env,
  alertId: string,
  fetcher: FetchFn = fetch,
): Promise<DisputeAlert> {
  const data = await whopRequest(env, `/dispute_alerts/${encodeURIComponent(alertId)}`, { fetcher });
  return normalizeDisputeAlert(data);
}

// ---- D1 row → client API shape --------------------------------------------
// The stored row is authoritative for money/status; the raw JSON supplies
// buyer/payment detail the row does not keep.

export interface DisputeRowLike {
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
  evidence_editable: number;
  evidence_locked_reason: string | null;
  evidence_submitted_at: string | null;
  acceptable: number;
  payment_id: string | null;
  product_id: string | null;
  variant_id: string | null;
  created_at: string;
  updated_at: string;
  raw_json: string | null;
}

export interface DisputeAlertRowLike {
  id: string;
  company_id: string;
  type: string;
  source: string | null;
  reason: string | null;
  amount_cents: number;
  currency: string;
  card_brand: string | null;
  fee_cents: number | null;
  auto_refunded: number;
  payment_id: string | null;
  product_id: string | null;
  reported_at: string | null;
  transaction_at: string | null;
}

export function disputeRowToApi(row: DisputeRowLike): Dispute {
  const raw = row.raw_json ? normalizeDispute(JSON.parse(row.raw_json) as unknown) : null;
  const card = raw?.payment ?? null;
  return {
    id: row.id,
    status: row.status,
    amount: row.amount_cents,
    currency: row.currency,
    fee: row.fee_cents,
    reason: (row.reason as DisputeReason | null) ?? raw?.reason ?? null,
    reason_code: row.reason_code,
    evidence_due_at: row.evidence_due_at,
    evidence_editable: row.evidence_editable === 1,
    evidence_locked_reason: row.evidence_locked_reason,
    evidence_submitted_at: row.evidence_submitted_at,
    acceptable: row.acceptable === 1,
    buyer: raw?.buyer ?? {
      user_id: row.buyer_user_id,
      member_id: null,
      name: row.buyer_name,
      username: null,
      email: row.buyer_email,
    },
    payment: {
      id: row.payment_id,
      // The raw payment amount when Whop reported one; the dispute amount
      // is the fallback (identical for a chargeback, but do not assume it).
      amount: card?.amount ?? row.amount_cents,
      card_brand: card?.card_brand ?? null,
      card_last4: card?.card_last4 ?? null,
      processor: card?.processor ?? null,
    },
    product_id: row.product_id,
    variant_id: row.variant_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
    account_id: row.company_id,
  };
}

export function disputeAlertRowToApi(row: DisputeAlertRowLike): DisputeAlert {
  return {
    id: row.id,
    type: row.type,
    source: row.source,
    reason: row.reason,
    amount: row.amount_cents,
    currency: row.currency,
    card_brand: row.card_brand,
    fee: row.fee_cents,
    auto_refunded: row.auto_refunded === 1,
    payment_id: row.payment_id,
    product_id: row.product_id,
    reported_at: row.reported_at,
    transaction_at: row.transaction_at,
    account_id: row.company_id,
  };
}
