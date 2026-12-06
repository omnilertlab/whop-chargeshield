// Whop webhooks v1 (Standard Webhooks).
// HMAC-SHA256 over `{webhook-id}.{webhook-timestamp}.{raw_body}` with the RAW
// ws_ secret (never strip the prefix, never base64-encode it), header
// `v1,<base64>`, constant-time compare, 5-min replay window, idempotent
// dedupe on webhook-id in D1 webhook_receipts, 2xx < 5s (heavy work via
// ctx.waitUntil in the worker route). Pin api_version "v1"; read account_id.

import type { Env } from "./env";
import {
  TELEGRAM_ALERT_CHAT_ID,
  formatInstallAlert,
  formatPlanAlert,
  formatUninstallAlert,
  sendLifecycleAlert,
} from "./alerts";
import {
  backfillWaiverMembershipId,
  getAlertSettings,
  getCompanyById,
  getCompanyPlan,
  getEntitlement,
  nowIso,
  parseAlertPrefs,
  slugify,
  updateEntitlementPeriodEnd,
  upsertCompany,
  upsertDispute,
  upsertDisputeAlert,
  upsertExperience,
} from "./db";
import {
  normalizeDispute,
  normalizeDisputeAlert,
  type Dispute,
  type DisputeAlert,
} from "./disputes";
import { alertsAllowed } from "./tiers";
import {
  formatAlertDiscord,
  formatAlertTelegram,
  formatDisputeDiscord,
  formatDisputeTelegram,
  sendDisputeNotifications,
} from "./notify";
import type { DisputeAlertRow, DisputeRow, Plan } from "./types";
import { logError } from "./log";

export const WEBHOOK_REPLAY_WINDOW_SECONDS = 300;

export interface WebhookEvent {
  id?: string;
  type?: string;
  api_version?: string;
  api_version_date?: string;
  timestamp?: string;
  account_id?: string;
  company_id?: string;
  data?: Record<string, unknown>;
}

export interface WebhookHandleResult {
  status: number;
  body: Record<string, unknown>;
  eventType?: string;
  duplicate?: boolean;
}

export interface HandleWebhookOptions {
  /** Override "now" (ms) — tests use this for replay checks. */
  nowMs?: number;
  /** When set, event processing is deferred via waitUntil instead of awaited. */
  waitUntil?: (promise: Promise<unknown>) => void;
  /** Injectable fetcher for alert sends (tests). */
  fetchFn?: typeof fetch;
}

function base64Encode(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i] as number);
  return btoa(binary);
}

function base64Decode(input: string): Uint8Array | null {
  try {
    const binary = atob(input);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

/** Constant-time comparison of equal-length buffers (timingSafeEqual equivalent). */
export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= (a[i] as number) ^ (b[i] as number);
  return diff === 0;
}

/** HMAC-SHA256 signature for a raw webhook payload (also used by tests). */
export async function signWebhookPayload(
  secret: string,
  webhookId: string,
  timestamp: string,
  rawBody: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${webhookId}.${timestamp}.${rawBody}`),
  );
  return base64Encode(new Uint8Array(sig));
}

/**
 * Verify the v1 signature header against the raw body. Returns false on any
 * malformed header, missing secret, or mismatch. Accepts multiple `v1,...`
 * values (space-separated) — passes if any matches.
 */
export async function verifyWebhookSignature(
  rawBody: string,
  webhookId: string,
  timestamp: string,
  signatureHeader: string | null | undefined,
  secret: string | null | undefined,
): Promise<boolean> {
  if (!secret || !webhookId || !timestamp || !signatureHeader) return false;
  const expected = await signWebhookPayload(secret, webhookId, timestamp, rawBody);
  const expectedBytes = base64Decode(expected);
  if (!expectedBytes) return false;
  const candidates = signatureHeader
    .split(/\s+/)
    .map((part) => part.trim())
    .filter((part) => part.startsWith("v1,"))
    .map((part) => part.slice(3));
  for (const candidate of candidates) {
    const bytes = base64Decode(candidate);
    if (bytes && timingSafeEqual(bytes, expectedBytes)) return true;
  }
  return false;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/**
 * Verify + dedupe a webhook delivery, then process it.
 * - Missing secret → 503 (log, do not crash).
 * - Bad/missing signature or stale timestamp (>300s) → 401.
 * - Duplicate webhook-id → 200 immediately, no reprocessing.
 * - api_version !== "v1" → 200, receipt stored, event ignored.
 * Processing runs via waitUntil when provided (production <5s 2xx),
 * otherwise awaited (tests / direct calls).
 */
export async function handleWebhook(
  env: Env,
  rawBody: string,
  headers: { get(name: string): string | null },
  opts: HandleWebhookOptions = {},
): Promise<WebhookHandleResult> {
  // Trim the stored secret: a pasted value can carry a trailing newline
  // (clipboard artifact) that silently breaks every HMAC. The correct
  // secret has no surrounding whitespace, so trimming a clean value is a
  // no-op.
  const secret = env.WHOP_WEBHOOK_SECRET?.trim();
  if (!secret) {
    logError("webhook_not_configured");
    return { status: 503, body: { error: "webhook_not_configured" } };
  }
  const webhookId = headers.get("webhook-id");
  const timestamp = headers.get("webhook-timestamp");
  const signature = headers.get("webhook-signature");
  if (!webhookId || !timestamp || !signature) {
    return { status: 401, body: { error: "unauthorized" } };
  }
  const nowMs = opts.nowMs ?? Date.now();
  const tsSeconds = Number(timestamp);
  if (!Number.isFinite(tsSeconds) || Math.abs(nowMs / 1000 - tsSeconds) > WEBHOOK_REPLAY_WINDOW_SECONDS) {
    return { status: 401, body: { error: "unauthorized", reason: "stale_timestamp" } };
  }
  const valid = await verifyWebhookSignature(rawBody, webhookId, timestamp, signature, secret);
  if (!valid) return { status: 401, body: { error: "unauthorized", reason: "bad_signature" } };

  let event: WebhookEvent;
  try {
    event = JSON.parse(rawBody) as WebhookEvent;
  } catch {
    return { status: 400, body: { error: "invalid_json" } };
  }

  // Dedupe first: one receipt row per webhook-id; duplicates stop here.
  const accountId = asString(event.account_id) ?? asString(event.company_id);
  const receipt = await env.DB.prepare(
    "INSERT OR IGNORE INTO webhook_receipts (webhook_id, event_type, account_id, received_at) VALUES (?, ?, ?, ?)",
  )
    .bind(webhookId, event.type ?? "unknown", accountId, nowIso())
    .run();
  const inserted = (receipt.meta as { changes?: number } | undefined)?.changes ?? 1;
  if (inserted === 0) {
    return { status: 200, body: { received: true, duplicate: true }, eventType: event.type, duplicate: true };
  }

  if (event.api_version !== "v1") {
    return { status: 200, body: { received: true, ignored: true }, eventType: event.type };
  }

  const work = processWebhookEvent(env, event, opts.fetchFn);
  // Failure handling (doubt-driven, 6 Dec 2026): the dedupe receipt is
  // inserted BEFORE processing, so a processing failure would leave a
  // receipt for an unprocessed event and silently drop Whop's retry as a
  // "duplicate". On failure the receipt is removed (handlers are
  // idempotent upserts, so reprocessing is safe) and the awaited path
  // answers 500 so Whop retries. The waitUntil path already returned 2xx,
  // so it can only log + clean up.
  const onFailure = async (err: unknown): Promise<void> => {
    logError("webhook_processing_failed", err, { event_type: event.type ?? "unknown" });
    try {
      await env.DB.prepare("DELETE FROM webhook_receipts WHERE webhook_id = ?").bind(webhookId).run();
    } catch {
      // Receipt cleanup is best-effort; the failure is already logged.
    }
  };
  if (opts.waitUntil) {
    opts.waitUntil(work.catch(onFailure));
  } else {
    try {
      await work;
    } catch (err) {
      await onFailure(err);
      return { status: 500, body: { error: "webhook_processing_failed" }, eventType: event.type };
    }
  }
  return { status: 200, body: { received: true }, eventType: event.type };
}

/** Ensure a company row exists before any FK-bound insert (webhook payloads
 * can arrive before app_installation.created). Title falls back to the id. */
async function ensureCompany(db: D1Database, accountId: string): Promise<void> {
  const existing = await getCompanyById(db, accountId);
  if (!existing) {
    await upsertCompany(db, { id: accountId, slug: slugify(accountId), title: accountId });
  }
}

function disputeRowFromNormalized(companyId: string, d: Dispute, raw: unknown, now: string): DisputeRow {
  return {
    id: d.id,
    company_id: companyId,
    buyer_user_id: d.buyer?.user_id ?? null,
    buyer_name: d.buyer?.name ?? null,
    buyer_email: d.buyer?.email ?? null,
    amount_cents: d.amount,
    currency: d.currency,
    fee_cents: d.fee,
    reason: d.reason,
    reason_code: d.reason_code,
    status: d.status,
    evidence_due_at: d.evidence_due_at,
    evidence_editable: d.evidence_editable ? 1 : 0,
    evidence_locked_reason: d.evidence_locked_reason,
    evidence_submitted_at: d.evidence_submitted_at,
    acceptable: d.acceptable ? 1 : 0,
    payment_id: d.payment?.id ?? null,
    product_id: d.product_id,
    variant_id: d.variant_id,
    evidence_json: null,
    created_at: d.created_at || now,
    updated_at: d.updated_at || now,
    raw_json: JSON.stringify(raw),
  };
}

function alertRowFromNormalized(companyId: string, a: DisputeAlert, now: string): DisputeAlertRow {
  return {
    id: a.id,
    company_id: companyId,
    type: a.type as DisputeAlertRow["type"],
    source: a.source as DisputeAlertRow["source"],
    reason: a.reason,
    amount_cents: a.amount,
    currency: a.currency,
    card_brand: a.card_brand,
    fee_cents: a.fee,
    auto_refunded: a.auto_refunded ? 1 : 0,
    payment_id: a.payment_id,
    product_id: a.product_id,
    reported_at: a.reported_at,
    transaction_at: a.transaction_at,
    created_at: now,
  };
}

/**
 * Fire seller dispute/alert notifications for a Pro/Scale company, gated
 * on the stored alert_prefs. Discord goes to the seller's webhook;
 * Telegram goes to the operator [WHOP] channel (the contract has no
 * per-seller Telegram bot-token field). Never throws; never fails the 2xx.
 */
async function maybeNotifyDispute(
  env: Env,
  companyId: string,
  companyTitle: string,
  row: DisputeRow,
  fetcher: typeof fetch,
): Promise<void> {
  try {
    const plan = await getCompanyPlan(env.DB, companyId);
    if (!alertsAllowed(plan)) return; // alerts are a Pro/Scale feature
    const settings = await getAlertSettings(env.DB, companyId);
    const prefs = parseAlertPrefs(settings?.prefs_json);
    if (!prefs.dispute_created_enabled) return;
    const telegramOn = settings?.telegram_enabled === 1 || settings === null;
    await sendDisputeNotifications(
      {
        discordWebhookUrl: settings?.discord_webhook_url ?? null,
        telegramBotToken: telegramOn ? env.TELEGRAM_BOT_TOKEN : null,
        telegramChatId: telegramOn ? (env.TELEGRAM_CHAT_ID ?? TELEGRAM_ALERT_CHAT_ID) : null,
      },
      formatDisputeTelegram(companyTitle, row),
      formatDisputeDiscord(companyTitle, row),
      fetcher,
    );
  } catch (err) {
    logError("dispute_alert_failed", err);
  }
}

async function maybeNotifyAlert(
  env: Env,
  companyId: string,
  companyTitle: string,
  row: DisputeAlertRow,
  fetcher: typeof fetch,
): Promise<void> {
  try {
    const plan = await getCompanyPlan(env.DB, companyId);
    if (!alertsAllowed(plan)) return; // alerts are a Pro/Scale feature
    const settings = await getAlertSettings(env.DB, companyId);
    const prefs = parseAlertPrefs(settings?.prefs_json);
    if (!prefs.dispute_alerts_enabled) return;
    const telegramOn = settings?.telegram_enabled === 1 || settings === null;
    await sendDisputeNotifications(
      {
        discordWebhookUrl: settings?.discord_webhook_url ?? null,
        telegramBotToken: telegramOn ? env.TELEGRAM_BOT_TOKEN : null,
        telegramChatId: telegramOn ? (env.TELEGRAM_CHAT_ID ?? TELEGRAM_ALERT_CHAT_ID) : null,
      },
      formatAlertTelegram(companyTitle, row),
      formatAlertDiscord(companyTitle, row),
      fetcher,
    );
  } catch (err) {
    logError("dispute_alert_failed", err);
  }
}

/** All handlers are idempotent and company-scoped by account_id. */
export async function processWebhookEvent(
  env: Env,
  event: WebhookEvent,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  const data = asRecord(event.data);
  const accountId = asString(event.account_id) ?? asString(event.company_id);
  const now = nowIso();
  const type = event.type ?? "unknown";

  // Cache the experience → company mapping from ANY event carrying an
  // experience_id (member / membership webhooks), so the Experience view
  // resolves from D1 even when the Whop lookup 404s for product-gated
  // (non-public) experiences. Idempotent upsert; the per-type handlers
  // below keep their own row writes.
  const experienceId = asString(data.experience_id);
  if (accountId && experienceId) {
    await ensureCompany(env.DB, accountId);
    // upsertExperience also attaches any Day-0 rows for this experience to
    // the company — the hub may have run unmapped before its first member
    // joined, and nothing the member did may be lost.
    await upsertExperience(env.DB, { id: experienceId, company_id: accountId, title: null });
  }

  switch (type) {
    case "app_installation.created": {
      if (!accountId) return;
      const account = asRecord(data.account);
      const title = asString(account.title) ?? asString(data.title) ?? accountId;
      await upsertCompany(env.DB, { id: accountId, slug: slugify(title), title }, now);
      await sendLifecycleAlert(env, formatInstallAlert(title, accountId), fetcher);
      return;
    }
    case "app_installation.deleted": {
      if (!accountId) return;
      const company = await getCompanyById(env.DB, accountId);
      await env.DB.prepare("UPDATE companies SET uninstalled_at = ?, updated_at = ? WHERE id = ?")
        .bind(now, now, accountId)
        .run();
      await sendLifecycleAlert(env, formatUninstallAlert(company?.title ?? accountId, accountId), fetcher);
      return;
    }
    case "member.created":
    case "member.updated": {
      // Mapping + Day-0 attach already done above (experience_id present).
      // NOTE (QA D-4, verified against the live Whop docs 6 Dec 2026):
      // member.created/updated data is a Member object (data.id is
      // "mber_...", data.user.id is "user_..."). It carries NO
      // membership id, so it cannot backfill waiver membership_id —
      // and the mber_ id must NOT be stored as a membership id. The
      // backfill lives on the membership.* events below, whose data.id
      // is the "mem_..." membership id. Nothing else to store here:
      // waivers/access events are member-driven.
      return;
    }
    case "membership.created":
    case "membership.updated":
    case "membership.activated": {
      // Mapping + Day-0 attach already done above (experience_id present).
      // QA D-4 backfill: membership payloads carry data.id = "mem_..."
      // and data.user_id. Stamp it onto that user's company-scoped
      // waivers so the evidence packet can print a real membership id
      // instead of null. A member can hold several memberships; the
      // latest webhook wins for their waivers in this company.
      if (accountId) {
        const membershipId = asString(data.id);
        const memberUserId = asString(data.user_id);
        if (membershipId && memberUserId) {
          await backfillWaiverMembershipId(env.DB, accountId, memberUserId, membershipId);
        }
      }
      // QA D-2: a membership set to cancel at period end keeps its
      // paid plan until current_period_end, then the read-time expiry
      // check in getEffectivePlan downgrades it to Free. Record the
      // period end the payload carries so the expiry has a real date.
      // A membership.updated with status canceled/expired is the
      // period-end cancel landing: end the entitlement at the period
      // end the payload carries, or now when it carries none.
      if (accountId) {
        const entitlement = await getEntitlement(env.DB, accountId);
        if (entitlement && entitlement.plan !== "free") {
          const periodEnd = asString(data.current_period_end);
          const status = asString(data.status);
          if (type === "membership.updated" && data.cancel_at_period_end === true && periodEnd) {
            await updateEntitlementPeriodEnd(env.DB, accountId, periodEnd, now);
          } else if (
            type === "membership.updated" &&
            (status === "canceled" || status === "expired")
          ) {
            await updateEntitlementPeriodEnd(env.DB, accountId, periodEnd ?? now, now);
          }
        }
      }
      return;
    }
    case "dispute.created":
    case "dispute.updated": {
      if (!accountId) return;
      await ensureCompany(env.DB, accountId);
      const dispute = normalizeDispute(data);
      if (!dispute.id) return;
      const existing = await env.DB.prepare("SELECT * FROM disputes WHERE id = ?")
        .bind(dispute.id)
        .first();
      const row = await upsertDispute(
        env.DB,
        disputeRowFromNormalized(accountId, dispute, data, now),
      );
      // Preserve staged evidence across a webhook upsert (the PATCH flow
      // stores evidence_json; a later dispute.updated must not wipe it).
      const prev = existing as { evidence_json?: string | null } | null;
      if (prev?.evidence_json) {
        await env.DB.prepare("UPDATE disputes SET evidence_json = ? WHERE id = ?")
          .bind(prev.evidence_json, dispute.id)
          .run();
      }
      // Alert once, on creation (updates change status silently — the
      // dashboard countdowns pick them up on next load).
      if (type === "dispute.created") {
        const company = await getCompanyById(env.DB, accountId);
        await maybeNotifyDispute(env, accountId, company?.title ?? accountId, row, fetcher);
      }
      return;
    }
    case "dispute_alert.created": {
      if (!accountId) return;
      await ensureCompany(env.DB, accountId);
      const alert = normalizeDisputeAlert(data);
      if (!alert.id) return;
      const row = await upsertDisputeAlert(env.DB, alertRowFromNormalized(accountId, alert, now));
      const company = await getCompanyById(env.DB, accountId);
      await maybeNotifyAlert(env, accountId, company?.title ?? accountId, row, fetcher);
      return;
    }
    case "payment.succeeded": {
      const metadata = asRecord(data.metadata);
      const plan = asString(metadata.plan);
      const metadataCompanyId = asString(metadata.company_id);
      const targetCompany = metadataCompanyId ?? accountId;
      // Checkout fulfillment: metadata.plan in pro/scale → entitlement.
      if ((plan === "pro" || plan === "scale") && targetCompany) {
        const planValue = plan as Plan;
        await ensureCompany(env.DB, targetCompany);
        const prevPlan = await getCompanyPlan(env.DB, targetCompany);
        await env.DB.prepare(
          "INSERT OR REPLACE INTO entitlements (company_id, plan, checkout_configuration_id, receipt_id, current_period_end, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        )
          .bind(
            targetCompany,
            planValue,
            asString(data.checkout_configuration_id) ?? asString(metadata.checkout_configuration_id),
            asString(data.receipt_id) ?? asString(data.id),
            asString(data.current_period_end),
            now,
          )
          .run();
        await env.DB.prepare("UPDATE companies SET plan = ?, updated_at = ? WHERE id = ?")
          .bind(planValue, now, targetCompany)
          .run();
        const company = await getCompanyById(env.DB, targetCompany);
        await sendLifecycleAlert(
          env,
          formatPlanAlert(company?.title ?? targetCompany, targetCompany, prevPlan, planValue),
          fetcher,
        );
        return;
      }
      return;
    }
    case "payment.failed": {
      // Receipt only — a failed payment is not a dispute; ChargeShield
      // does not create a risk row for it (no operator alert either).
      return;
    }
    case "payment.created":
    case "payment.authorized":
    case "payment.pending":
      // Receipt only — no dispute row.
      return;
    case "payment.canceled":
    case "membership.canceled": {
      // QA D-2: a cancellation ends the paid entitlement at the end
      // of its current period, never immediately. Record the period
      // end the payload carries (payment: current_period_end when
      // present; membership: current_period_end). With no period-end
      // timestamp in the payload the stored period end is left
      // untouched: the paid period is never shortened on a guess, and
      // the read-time expiry check in getEffectivePlan still
      // downgrades the company to Free once that period has passed.
      // (DECISIONS D5: no dedicated membership cancel event exists in
      // v1; membership.canceled is handled defensively here in case
      // one ever arrives, and membership.updated is the real signal.)
      if (accountId) {
        const entitlement = await getEntitlement(env.DB, accountId);
        if (entitlement && entitlement.plan !== "free") {
          const periodEnd = asString(data.current_period_end);
          if (periodEnd) {
            await updateEntitlementPeriodEnd(env.DB, accountId, periodEnd, now);
          }
        }
      }
      return;
    }
    default:
      // Unknown types → 200, receipt stored, ignored.
      return;
  }
}
