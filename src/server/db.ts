// D1 helpers for ChargeShield. All SQL is kept deliberately simple
// (INSERT OR REPLACE / OR IGNORE, SELECT ... WHERE ... [ORDER BY ...]
// [LIMIT n], UPDATE ... SET ... WHERE ..., DELETE ... WHERE ...) so
// test/fake-d1.ts can execute it exactly. Filtering that needs LIKE, OR,
// or arithmetic is done in JS after a company-scoped fetch — the lists
// here are small and company-scoped, so this costs nothing.

import type { Env } from "./env";
import type {
  AccessEventRow,
  AccessEventType,
  AlertSettingsRow,
  CompanyRow,
  DisputeAlertRow,
  DisputeRow,
  ExperienceRow,
  Plan,
  WaiverRow,
} from "./types";
import { DEFAULT_ALERT_PREFS, type AlertPrefs } from "./types";

export function nowIso(): string {
  return new Date().toISOString();
}

/** "Trading & Markets!" -> "trading-markets". */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "company";
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;
}

// ---- Companies / experiences ---------------------------------------------

export async function getCompanyById(db: D1Database, id: string): Promise<CompanyRow | null> {
  return (await db.prepare("SELECT * FROM companies WHERE id = ?").bind(id).first()) as CompanyRow | null;
}

export async function getCompanyBySlug(db: D1Database, slug: string): Promise<CompanyRow | null> {
  return (await db
    .prepare("SELECT * FROM companies WHERE slug = ?")
    .bind(slug)
    .first()) as CompanyRow | null;
}

/** Upsert a company row by id (install / reinstall). Preserves plan on reinstall. */
export async function upsertCompany(
  db: D1Database,
  company: { id: string; slug: string; title: string },
  now = nowIso(),
): Promise<CompanyRow> {
  const existing = await getCompanyById(db, company.id);
  if (existing) {
    await db
      .prepare("UPDATE companies SET title = ?, slug = ?, uninstalled_at = ?, updated_at = ? WHERE id = ?")
      .bind(company.title, company.slug, null, now, company.id)
      .run();
    return (await getCompanyById(db, company.id)) as CompanyRow;
  }
  // Slug is UNIQUE: suffix on collision with a different company.
  let slug = company.slug;
  let n = 2;
  while (await getCompanyBySlug(db, slug)) {
    slug = `${company.slug}-${n++}`;
  }
  await db
    .prepare(
      "INSERT INTO companies (id, slug, title, plan, installed_at, uninstalled_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(company.id, slug, company.title, "free", now, null, now, now)
    .run();
  return (await getCompanyById(db, company.id)) as CompanyRow;
}

export async function getCompanyPlan(db: D1Database, companyId: string): Promise<Plan> {
  return getEffectivePlan(db, companyId);
}

/**
 * Effective plan, entitlement-aware (QA D-2, 6 Dec 2026): a paid
 * entitlement is Free once its current_period_end has passed. The
 * entitlements row governs when one exists (it is written by the
 * payment.succeeded fulfillment webhook); companies with no
 * entitlement row fall back to companies.plan (legacy / seeded rows).
 * Read-time only: no cron exists to sweep expiries, so every gate
 * must call this instead of reading companies.plan directly.
 */
export async function getEffectivePlan(
  db: D1Database,
  companyId: string,
  nowMs: number = Date.now(),
): Promise<Plan> {
  const row = await getCompanyById(db, companyId);
  const storedPlan = (row?.plan ?? "free") as Plan;
  const entitlement = await getEntitlement(db, companyId);
  if (!entitlement) return storedPlan;
  const plan = (entitlement.plan ?? storedPlan) as Plan;
  if (plan === "free") return "free";
  const end = entitlement.current_period_end;
  if (typeof end === "string" && end.length > 0) {
    const endMs = Date.parse(end);
    if (Number.isFinite(endMs) && endMs <= nowMs) return "free";
  }
  return plan;
}

export interface EntitlementRowLike {
  company_id: string;
  plan: Plan;
  checkout_configuration_id: string | null;
  receipt_id: string | null;
  current_period_end: string | null;
  updated_at: string;
}

export async function getEntitlement(
  db: D1Database,
  companyId: string,
): Promise<EntitlementRowLike | null> {
  return (await db
    .prepare("SELECT * FROM entitlements WHERE company_id = ?")
    .bind(companyId)
    .first()) as EntitlementRowLike | null;
}

/**
 * Record when a paid entitlement ends (QA D-2): called by the
 * cancellation webhook handlers. Sets current_period_end to the
 * period end the payload carries; callers that have no period-end
 * timestamp leave the stored value untouched (the paid period is
 * never shortened on a guess). Returns false when no entitlement
 * row exists to update.
 */
export async function updateEntitlementPeriodEnd(
  db: D1Database,
  companyId: string,
  periodEnd: string,
  now = nowIso(),
): Promise<boolean> {
  const result = await db
    .prepare("UPDATE entitlements SET current_period_end = ?, updated_at = ? WHERE company_id = ?")
    .bind(periodEnd, now, companyId)
    .run();
  return ((result.meta as { changes?: number } | undefined)?.changes ?? 0) > 0;
}

/**
 * Backfill waiver membership_id from a membership webhook (QA D-4):
 * membership.created/updated carry data.id = "mem_..." and
 * data.user_id. Only company-scoped waivers for that user are
 * updated (Day-0 waivers carry no company yet and the membership
 * payload carries no experience_id, so they cannot be matched
 * safely; they pick the id up only if a later membership webhook
 * arrives after the experience is mapped). Never throws: the
 * caller must not fail a webhook 2xx over a backfill.
 */
export async function backfillWaiverMembershipId(
  db: D1Database,
  companyId: string,
  userId: string,
  membershipId: string,
): Promise<number> {
  try {
    const result = await db
      .prepare("UPDATE waivers SET membership_id = ? WHERE user_id = ? AND company_id = ?")
      .bind(membershipId, userId, companyId)
      .run();
    return (result.meta as { changes?: number } | undefined)?.changes ?? 0;
  } catch {
    return 0;
  }
}

export async function getExperience(db: D1Database, id: string): Promise<ExperienceRow | null> {
  return (await db.prepare("SELECT * FROM experiences WHERE id = ?").bind(id).first()) as ExperienceRow | null;
}

/**
 * Upsert an experience row (experience → company mapping). Written by the
 * Whop API fallback in resolveExperienceCompany and by member webhooks
 * that carry an experience_id — never by the client. Title is best-effort
 * (webhook events carry no name); the API lookup supplies the real name.
 * Also attaches any Day-0 rows for this experience to the company (see
 * attachDay0Rows) — the hub may have run unmapped before its first member
 * joined, and nothing the member did may be lost.
 */
export async function upsertExperience(
  db: D1Database,
  experience: { id: string; company_id: string; title: string | null },
  now = nowIso(),
): Promise<ExperienceRow> {
  const existing = await getExperience(db, experience.id);
  if (existing) {
    await db
      .prepare("UPDATE experiences SET company_id = ?, title = ? WHERE id = ?")
      .bind(experience.company_id, experience.title ?? existing.title, experience.id)
      .run();
  } else {
    await db
      .prepare("INSERT INTO experiences (id, company_id, title, created_at) VALUES (?, ?, ?, ?)")
      .bind(experience.id, experience.company_id, experience.title, now)
      .run();
  }
  await attachDay0Rows(db, experience.id, experience.company_id);
  return (await getExperience(db, experience.id)) as ExperienceRow;
}

// ---- Waivers ---------------------------------------------------------------

export async function getWaiver(
  db: D1Database,
  id: string,
): Promise<WaiverRow | null> {
  return (await db.prepare("SELECT * FROM waivers WHERE id = ?").bind(id).first()) as WaiverRow | null;
}

/** Latest waiver for one member on one experience (company- or Day-0-scoped). */
export async function getWaiverForMember(
  db: D1Database,
  experienceId: string,
  userId: string,
): Promise<WaiverRow | null> {
  const { results } = await db
    .prepare("SELECT * FROM waivers WHERE experience_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 1")
    .bind(experienceId, userId)
    .all();
  return (results[0] as unknown as WaiverRow | undefined) ?? null;
}

/** All waivers for a company, newest first (search + paging done in JS). */
export async function listWaiversForCompany(db: D1Database, companyId: string): Promise<WaiverRow[]> {
  const { results } = await db
    .prepare("SELECT * FROM waivers WHERE company_id = ? ORDER BY created_at DESC")
    .bind(companyId)
    .all();
  return results as unknown as WaiverRow[];
}

/** Distinct members with a signed waiver for a company (Free 50-member cap). */
export async function countSignedWaiverMembers(db: D1Database, companyId: string): Promise<number> {
  const { results } = await db
    .prepare("SELECT user_id FROM waivers WHERE company_id = ? AND status = ?")
    .bind(companyId, "signed")
    .all();
  return new Set((results as unknown as { user_id: string }[]).map((r) => r.user_id)).size;
}

export async function countWaiversSigned(db: D1Database, companyId: string): Promise<number> {
  const row = (await db
    .prepare("SELECT COUNT(*) AS n FROM waivers WHERE company_id = ? AND status = ?")
    .bind(companyId, "signed")
    .first()) as { n: number } | null;
  return row?.n ?? 0;
}

export async function insertWaiver(
  db: D1Database,
  waiver: {
    id: string;
    company_id: string | null;
    experience_id: string;
    user_id: string;
    member_display: string;
    member_email: string;
    membership_id: string | null;
    policy_version: string;
    policy_hash: string;
    status: "signed" | "pending";
    accepted_at: string | null;
  },
  now = nowIso(),
): Promise<WaiverRow> {
  await db
    .prepare(
      "INSERT INTO waivers (id, company_id, experience_id, user_id, member_display, member_email, membership_id, policy_version, policy_hash, status, accepted_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      waiver.id,
      waiver.company_id,
      waiver.experience_id,
      waiver.user_id,
      waiver.member_display,
      waiver.member_email,
      waiver.membership_id,
      waiver.policy_version,
      waiver.policy_hash,
      waiver.status,
      waiver.accepted_at,
      now,
    )
    .run();
  return (await getWaiver(db, waiver.id)) as WaiverRow;
}

// ---- Access events ---------------------------------------------------------

export async function insertAccessEvent(
  db: D1Database,
  event: {
    id: string;
    company_id: string | null;
    experience_id: string;
    user_id: string;
    type: AccessEventType;
  },
  now = nowIso(),
): Promise<AccessEventRow> {
  await db
    .prepare(
      "INSERT INTO access_events (id, company_id, experience_id, user_id, type, at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(event.id, event.company_id, event.experience_id, event.user_id, event.type, now, now)
    .run();
  return (await db
    .prepare("SELECT * FROM access_events WHERE id = ?")
    .bind(event.id)
    .first()) as AccessEventRow;
}

/** This member's access events for one experience, chronological. */
export async function listAccessEventsForMember(
  db: D1Database,
  experienceId: string,
  userId: string,
  limit = 100,
): Promise<AccessEventRow[]> {
  const { results } = await db
    .prepare("SELECT * FROM access_events WHERE experience_id = ? AND user_id = ? ORDER BY at ASC")
    .bind(experienceId, userId)
    .all();
  return (results as unknown as AccessEventRow[]).slice(0, limit);
}

/** One buyer's access events for a company (evidence packet), chronological. */
export async function listAccessEventsForBuyer(
  db: D1Database,
  companyId: string,
  userId: string,
  limit = 100,
): Promise<AccessEventRow[]> {
  const { results } = await db
    .prepare("SELECT * FROM access_events WHERE company_id = ? AND user_id = ? ORDER BY at ASC")
    .bind(companyId, userId)
    .all();
  return (results as unknown as AccessEventRow[]).slice(0, limit);
}

// ---- Disputes / alerts ------------------------------------------------------

export async function getDispute(db: D1Database, id: string): Promise<DisputeRow | null> {
  return (await db.prepare("SELECT * FROM disputes WHERE id = ?").bind(id).first()) as DisputeRow | null;
}

export async function listDisputesForCompany(db: D1Database, companyId: string): Promise<DisputeRow[]> {
  const { results } = await db
    .prepare("SELECT * FROM disputes WHERE company_id = ? ORDER BY created_at DESC")
    .bind(companyId)
    .all();
  return results as unknown as DisputeRow[];
}

export async function listAlertsForCompany(db: D1Database, companyId: string): Promise<DisputeAlertRow[]> {
  const { results } = await db
    .prepare("SELECT * FROM dispute_alerts WHERE company_id = ? ORDER BY created_at DESC")
    .bind(companyId)
    .all();
  return results as unknown as DisputeAlertRow[];
}

/** Upsert a dispute row from a normalized Whop payload (webhook / API sync). */
export async function upsertDispute(
  db: D1Database,
  row: DisputeRow,
): Promise<DisputeRow> {
  await db
    .prepare(
      "INSERT OR REPLACE INTO disputes (id, company_id, buyer_user_id, buyer_name, buyer_email, amount_cents, currency, fee_cents, reason, reason_code, status, evidence_due_at, evidence_editable, evidence_locked_reason, evidence_submitted_at, acceptable, payment_id, product_id, variant_id, evidence_json, created_at, updated_at, raw_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      row.id,
      row.company_id,
      row.buyer_user_id,
      row.buyer_name,
      row.buyer_email,
      row.amount_cents,
      row.currency,
      row.fee_cents,
      row.reason,
      row.reason_code,
      row.status,
      row.evidence_due_at,
      row.evidence_editable,
      row.evidence_locked_reason,
      row.evidence_submitted_at,
      row.acceptable,
      row.payment_id,
      row.product_id,
      row.variant_id,
      row.evidence_json,
      row.created_at,
      row.updated_at,
      row.raw_json,
    )
    .run();
  return (await getDispute(db, row.id)) as DisputeRow;
}

export async function upsertDisputeAlert(
  db: D1Database,
  row: DisputeAlertRow,
): Promise<DisputeAlertRow> {
  await db
    .prepare(
      "INSERT OR REPLACE INTO dispute_alerts (id, company_id, type, source, reason, amount_cents, currency, card_brand, fee_cents, auto_refunded, payment_id, product_id, reported_at, transaction_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      row.id,
      row.company_id,
      row.type,
      row.source,
      row.reason,
      row.amount_cents,
      row.currency,
      row.card_brand,
      row.fee_cents,
      row.auto_refunded,
      row.payment_id,
      row.product_id,
      row.reported_at,
      row.transaction_at,
      row.created_at,
    )
    .run();
  return (await db
    .prepare("SELECT * FROM dispute_alerts WHERE id = ?")
    .bind(row.id)
    .first()) as DisputeAlertRow;
}

// ---- Alert settings ---------------------------------------------------------

export async function getAlertSettings(
  db: D1Database,
  companyId: string,
): Promise<AlertSettingsRow | null> {
  return (await db
    .prepare("SELECT * FROM alert_settings WHERE company_id = ?")
    .bind(companyId)
    .first()) as AlertSettingsRow | null;
}

export function parseAlertPrefs(json: string | null | undefined): AlertPrefs {
  if (!json) return { ...DEFAULT_ALERT_PREFS };
  try {
    const parsed: unknown = JSON.parse(json);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const p = parsed as Partial<AlertPrefs>;
      return {
        dispute_alerts_enabled:
          typeof p.dispute_alerts_enabled === "boolean" ? p.dispute_alerts_enabled : DEFAULT_ALERT_PREFS.dispute_alerts_enabled,
        dispute_created_enabled:
          typeof p.dispute_created_enabled === "boolean" ? p.dispute_created_enabled : DEFAULT_ALERT_PREFS.dispute_created_enabled,
        // NOTE (QA D-1): deadline_reminder_hours was removed. Stored
        // prefs_json rows that still carry it are tolerated here and
        // the field is dropped; deadline alerts are event-driven only.
      };
    }
  } catch {
    // fall through to defaults
  }
  return { ...DEFAULT_ALERT_PREFS };
}

/** Public settings shape: never returns the webhook URL, only whether one is set. */
export function publicAlertSettings(
  row: AlertSettingsRow | null,
  telegramConfigured: boolean,
): { discord_webhook_set: boolean; telegram_enabled: boolean; alert_prefs: AlertPrefs } {
  return {
    discord_webhook_set: row?.discord_webhook_url !== null && row?.discord_webhook_url !== undefined && row.discord_webhook_url !== "",
    telegram_enabled: telegramConfigured && (row?.telegram_enabled === 1 || row === null),
    alert_prefs: parseAlertPrefs(row?.prefs_json),
  };
}

// ---- Packet usage (Free 1-sample-preview cap) -------------------------------

export async function getPacketUsage(db: D1Database, companyId: string): Promise<number> {
  const row = (await db
    .prepare("SELECT packets_generated AS n FROM packet_usage WHERE company_id = ?")
    .bind(companyId)
    .first()) as { n: number } | null;
  return row?.n ?? 0;
}

export async function incrementPacketUsage(db: D1Database, companyId: string, now = nowIso()): Promise<number> {
  const current = await getPacketUsage(db, companyId);
  await db
    .prepare(
      "INSERT OR REPLACE INTO packet_usage (company_id, packets_generated, updated_at) VALUES (?, ?, ?)",
    )
    .bind(companyId, current + 1, now)
    .run();
  return current + 1;
}

// ---- Day-0 attach -----------------------------------------------------------

export interface AttachDay0Result {
  waiversMoved: number;
  accessEventsMoved: number;
}

/**
 * Attach every Day-0 row for one experience to its company (called when a
 * member webhook first carries both experience_id and company_id). Moves
 * waivers and access_events from company_id NULL to the company, then
 * deletes nothing — the rows ARE the company rows now (company_id is
 * updated in place). If the member already has a company waiver for the
 * same experience, the Day-0 row is kept only when the company has no
 * signed waiver for that member+experience (a signed waiver is never
 * overwritten by a pending Day-0 row). Returns how many rows moved.
 * Never throws — the caller must not fail a webhook 2xx over a backfill.
 */
export async function attachDay0Rows(
  db: D1Database,
  experienceId: string,
  companyId: string,
): Promise<AttachDay0Result> {
  const moved: AttachDay0Result = { waiversMoved: 0, accessEventsMoved: 0 };
  try {
    const { results: day0Waivers } = await db
      .prepare("SELECT * FROM waivers WHERE experience_id = ? AND company_id IS NULL")
      .bind(experienceId)
      .all();
    for (const w of day0Waivers as unknown as WaiverRow[]) {
      // Only skip when a DIFFERENT (already company-attached) signed
      // waiver exists for the same member.
      const companySigned = (await db
        .prepare(
          "SELECT * FROM waivers WHERE experience_id = ? AND user_id = ? AND company_id IS NOT NULL AND status = ?",
        )
        .bind(experienceId, w.user_id, "signed")
        .first()) as WaiverRow | null;
      if (companySigned && w.status !== "signed") {
        // Pending Day-0 row superseded by a signed company waiver — drop it.
        await db.prepare("DELETE FROM waivers WHERE id = ?").bind(w.id).run();
        continue;
      }
      await db
        .prepare("UPDATE waivers SET company_id = ? WHERE id = ?")
        .bind(companyId, w.id)
        .run();
      moved.waiversMoved += 1;
    }
    const { results: day0Events } = await db
      .prepare("SELECT * FROM access_events WHERE experience_id = ? AND company_id IS NULL")
      .bind(experienceId)
      .all();
    for (const e of day0Events as unknown as AccessEventRow[]) {
      await db
        .prepare("UPDATE access_events SET company_id = ? WHERE id = ?")
        .bind(companyId, e.id)
        .run();
      moved.accessEventsMoved += 1;
    }
    return moved;
  } catch {
    return moved;
  }
}

export type { Env };
