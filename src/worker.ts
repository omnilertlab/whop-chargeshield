// ChargeShield worker — single unified Cloudflare Worker + Static Assets.
// Hono API + SPA fallback serving static assets.
// /health needs no auth and writes nothing. Every other /api/* route
// (except /api/webhooks/*) requires x-whop-user-token.
//
// API contract (resolved, see DESIGN_NOTES.md §Contract mismatches):
// - All money in CENTS server-side (Whop whole units ×100).
// - dispute_win_rate is a 0–1 fraction, null with no resolved disputes;
//   dashboard also returns disputes_won / disputes_lost / disputes_prevented.
// - Card fields standardized: card_brand + card_last4 everywhere.
// - Dispute detail returns {dispute, evidence, waiver}.
// - Packet billing/terms inner shapes are explicit (see server/packet.ts).
// - GET /api/dashboard/:companyId/settings returns stored alert_prefs.

import { Hono, type Context } from "hono";
import type { JWTPayload } from "jose";
import { AuthError, verifyUserToken } from "./server/auth";
import {
  AccessCheckUnavailable,
  checkAccess,
  isDashboardAdmin,
  isExperienceAllowed,
  type AccessResult,
} from "./server/whop";
import {
  getAlertSettings,
  getCompanyById,
  getCompanyPlan,
  getDispute,
  getExperience,
  getWaiverForMember,
  incrementPacketUsage,
  insertAccessEvent,
  insertWaiver,
  listAccessEventsForBuyer,
  listAccessEventsForMember,
  listAlertsForCompany,
  listDisputesForCompany,
  listWaiversForCompany,
  newId,
  nowIso,
  publicAlertSettings,
  slugify,
  upsertCompany,
  upsertDispute,
  upsertExperience,
  countWaiversSigned,
} from "./server/db";
import { retrieveExperience, syncAccountExperiences } from "./server/experiences";
import {
  alertsAllowed,
  canPreviewPacket,
  canTrackNewMember,
  canUploadEvidence,
  csvAllowed,
  limitsFor,
  type Plan,
} from "./server/tiers";
import { getPolicy } from "./server/policy";
import {
  acceptDisputeOnWhop,
  disputeAlertRowToApi,
  disputeRowToApi,
  normalizeDispute,
  OPEN_STATUSES,
  patchDisputeEvidence,
  submitDisputeToWhop,
  uploadDisputeEvidence,
  UploadEvidenceError,
  WhopApiError,
  WhopNotConfigured,
  type UploadEvidenceFile,
} from "./server/disputes";
import { buildPacket, renderPacketHtml } from "./server/packet";
import { handleWebhook } from "./server/webhooks";
import {
  AlertSettingsError,
  saveAlertSettings,
} from "./server/notify";
import {
  BillingNotConfigured,
  CheckoutError,
  createCheckoutConfiguration,
  type BillingPeriod,
} from "./server/checkout";
import type { Env } from "./server/env";
import type {
  AccessEventRow,
  AccessEventType,
  AlertPrefs,
  DisputeEvidence,
  DisputeRow,
  WaiverRow,
} from "./server/types";
import { EVIDENCE_KEYS } from "./server/types";
import { WHOP_API_VERSION_DATE } from "./server/env";
import { logError } from "./server/log";

// NOTE: keep this a module-private const — named exports from the worker
// entrypoint are interpreted by workerd as service bindings/handlers, and a
// string export breaks `wrangler dev` (SERVICE_VERSION type error).
const SERVICE_VERSION = "0.1.0";

type AppContext = Context<{ Bindings: Env }>;

export interface AppDeps {
  verifyUserToken?: (token: string, env: Env) => Promise<{ userId: string; payload?: JWTPayload }>;
  checkAccess?: (env: Env, userId: string, resourceId: string) => Promise<AccessResult>;
  fetchFn?: typeof fetch;
}

function jsonError(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status });
}

/** Authenticate an /api/* request. Returns userId + the verified token
 * payload (payload is undefined for test doubles that only return a user). */
async function authenticate(
  c: AppContext,
  deps: AppDeps,
): Promise<{ userId: string; payload?: JWTPayload } | Response> {
  const env = c.env;
  if (!env.WHOP_APP_ID) return jsonError(503, { error: "app_not_configured" });
  const token = c.req.header("x-whop-user-token");
  if (!token) return jsonError(401, { error: "unauthorized" });
  const verify = deps.verifyUserToken ?? ((t: string, e: Env) => verifyUserToken(t, e));
  try {
    const { userId, payload } = await verify(token, env);
    return { userId, payload };
  } catch (err) {
    if (err instanceof AuthError && err.code === "app_not_configured") {
      return jsonError(503, { error: "app_not_configured" });
    }
    return jsonError(401, { error: "unauthorized" });
  }
}

async function runCheckAccess(
  c: AppContext,
  deps: AppDeps,
  userId: string,
  resourceId: string,
): Promise<AccessResult | Response> {
  const check = deps.checkAccess ?? ((e: Env, u: string, r: string) => checkAccess(e, u, r));
  try {
    return await check(c.env, userId, resourceId);
  } catch (err) {
    if (err instanceof AccessCheckUnavailable) {
      return jsonError(503, { error: "access_check_unavailable" });
    }
    throw err;
  }
}

async function readJsonBody(c: AppContext): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = await c.req.json();
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Resolve the company for an experience, in order:
 * 1. the experiences D1 row (written by webhooks / a prior API lookup);
 * 2. the ?company_id= query param the SPA passes — ONLY when the caller
 *    also has access to that company (checkAccess). An unverified param
 *    is ignored: trusting it blind would let any member with access to
 *    one experience poison the experience → company mapping and write
 *    waivers into another company (doubt-driven finding, 6 Dec 2026).
 * 3. a live Whop API lookup (GET /experiences/{id} → company.id), cached
 *    by writing the experiences row.
 * Returns null when the experience cannot be resolved — the caller runs
 * Day-0 mode (experience-scoped, no company) and never invents one.
 */
async function resolveExperienceCompany(
  c: AppContext,
  experienceId: string,
  deps: AppDeps,
  userId: string,
): Promise<{ companyId: string; companyTitle: string | null } | null> {
  const exp = await getExperience(c.env.DB, experienceId);
  if (exp) {
    const company = await getCompanyById(c.env.DB, exp.company_id);
    return { companyId: exp.company_id, companyTitle: company?.title ?? null };
  }
  const companyId = c.req.query("company_id");
  if (companyId) {
    const coAccess = await runCheckAccess(c, deps, userId, companyId);
    if (!(coAccess instanceof Response) && coAccess.has_access) {
      const company = await getCompanyById(c.env.DB, companyId);
      return { companyId, companyTitle: company?.title ?? null };
    }
    // Unverified param: fall through to the Whop lookup / Day-0.
  }
  const retrieved = await retrieveExperience(c.env, experienceId, deps.fetchFn);
  if (retrieved.ok) {
    const { companyId: liveCompanyId, companyTitle: liveTitle, companyRoute, name } = retrieved.experience;
    await upsertCompany(c.env.DB, {
      id: liveCompanyId,
      slug: slugify(companyRoute ?? liveTitle ?? liveCompanyId),
      title: liveTitle ?? liveCompanyId,
    });
    await upsertExperience(c.env.DB, {
      id: experienceId,
      company_id: liveCompanyId,
      title: name,
    });
    return { companyId: liveCompanyId, companyTitle: liveTitle };
  }
  return null;
}

// Day-0 scope: an experience whose company cannot be resolved (no D1 row,
// no ?company_id=, Whop lookup fails — the normal state for a product-gated
// hub before its first member joins) does NOT 404. Once checkAccess has
// passed, it runs in Experience-scoped Day-0 mode: the waiver gate and
// access logging work immediately, persisted keyed by experience_id with
// no company yet. When the first member webhook later learns the company,
// attachDay0Rows moves those rows into the company tables.
type ExperienceScope =
  | { kind: "company"; companyId: string; companyTitle: string | null }
  | { kind: "day0" };

async function resolveExperienceScope(
  c: AppContext,
  experienceId: string,
  deps: AppDeps,
  userId: string,
): Promise<ExperienceScope> {
  const resolved = await resolveExperienceCompany(c, experienceId, deps, userId);
  if (!resolved) return { kind: "day0" };
  return { kind: "company", companyId: resolved.companyId, companyTitle: resolved.companyTitle };
}

/** Best-effort member display name + email from the Whop API (GET
 * /users/{id}); falls back to the bare user id. Never throws. */
async function memberProfile(
  env: Env,
  userId: string,
  fetcher: typeof fetch,
): Promise<{ display: string; email: string }> {
  const fallback = { display: userId, email: "" };
  if (!env.WHOP_API_KEY) return fallback;
  try {
    const base = (env.WHOP_API_BASE || "https://api.whop.com/api/v1").replace(/\/$/, "");
    const res = await fetcher(`${base}/users/${encodeURIComponent(userId)}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${env.WHOP_API_KEY}`,
        "Api-Version-Date": env.WHOP_API_VERSION_DATE || WHOP_API_VERSION_DATE,
      },
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as { name?: unknown; username?: unknown; email?: unknown };
    const display =
      typeof data.name === "string" && data.name.trim()
        ? data.name.trim()
        : typeof data.username === "string" && data.username.trim()
          ? data.username.trim()
          : userId;
    const email = typeof data.email === "string" ? data.email : "";
    return { display, email };
  } catch {
    return fallback;
  }
}

/** Protected revenue = money in disputes the seller kept: won + prevented. */
function protectedRevenueCents(disputes: DisputeRow[]): number {
  return disputes
    .filter((d) => d.status === "won" || d.status === "prevented")
    .reduce((sum, d) => sum + d.amount_cents, 0);
}

/** Win rate consistent with the gauge: (won + prevented) / resolved;
 * null when no dispute has been decided yet. */
function winRate(disputes: DisputeRow[]): number | null {
  const won = disputes.filter((d) => d.status === "won").length;
  const lost = disputes.filter((d) => d.status === "lost").length;
  const prevented = disputes.filter((d) => d.status === "prevented").length;
  const resolved = won + lost + prevented;
  if (resolved === 0) return null;
  return (won + prevented) / resolved;
}

/** Client-facing Waiver (null ids become "" to match the client types). */
function waiverToApi(w: WaiverRow): Record<string, unknown> {
  return {
    id: w.id,
    user_id: w.user_id,
    member_display: w.member_display,
    member_email: w.member_email,
    membership_id: w.membership_id ?? "",
    experience_id: w.experience_id,
    company_id: w.company_id ?? "",
    policy_version: w.policy_version,
    policy_hash: w.policy_hash,
    status: w.status,
    accepted_at: w.accepted_at,
    created_at: w.created_at,
  };
}

function accessEventToApi(e: AccessEventRow): { id: string; type: string; at: string } {
  return { id: e.id, type: e.type, at: e.at };
}

/** Parse a cursor produced by encodeCursor (base64 offset). Invalid → 0. */
function decodeCursor(cursor: string | null | undefined): number {
  if (!cursor) return 0;
  try {
    const n = Number(atob(cursor));
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function encodeCursor(offset: number): string {
  return btoa(String(offset));
}

const ACCESS_TYPES: AccessEventType[] = ["gate_view", "gate_accept", "page_view", "content_access"];

/** Whitelist + validate a stage body. Returns the cleaned evidence or null
 * when nothing stageable was sent. */
function parseEvidenceBody(body: Record<string, unknown> | null): Partial<DisputeEvidence> | null {
  const raw = body?.evidence;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const out: Partial<DisputeEvidence> = {};
  for (const key of EVIDENCE_KEYS) {
    const v = rec[key];
    if (v === undefined || v === null) continue;
    if (key === "documents") {
      if (!Array.isArray(v)) return null;
      const docs = v.filter((d) => typeof d === "string");
      if (docs.length !== v.length) return null;
      out.documents = docs as string[];
      continue;
    }
    if (typeof v !== "string") return null;
    if (v.length > 10000) return null;
    (out as Record<string, string>)[key] = v;
  }
  return out;
}

export function createApp(deps: AppDeps = {}): Hono<{ Bindings: Env }> {
  const app = new Hono<{ Bindings: Env }>();

  app.onError((err, c) => {
    logError("request_failed", err);
    return c.json({ error: "internal_error" }, 500);
  });

  // Security headers (CRO fix #3 / QA item 7, 2026-12-06): HSTS with a
  // STAGED max-age first (24h soak — raise to 31536000 + includeSubDomains
  // only after the staged period proves clean), plus nosniff, on EVERY
  // response: Worker JSON, webhook replies, and the SPA/static assets
  // alike. Hono merges c.header() values set after next() into the final
  // response, including raw Response returns (covered by test).
  app.use("*", async (c, next) => {
    await next();
    c.header("Strict-Transport-Security", "max-age=86400");
    c.header("X-Content-Type-Options", "nosniff");
  });

  // ---- Health: no auth, no DB write -------------------------------------
  app.get("/health", (c) =>
    c.json({ ok: true, service: "chargeshield", version: SERVICE_VERSION }),
  );

  // ---- Member experience (Day-0 safe) ------------------------------------
  app.get("/api/experience/:experienceId", async (c) => {
    const auth = await authenticate(c, deps);
    if (auth instanceof Response) return auth;
    const experienceId = c.req.param("experienceId");
    const access = await runCheckAccess(c, deps, auth.userId, experienceId);
    if (access instanceof Response) return access;
    if (!isExperienceAllowed(access)) return jsonError(403, { error: "forbidden" });

    const scope = await resolveExperienceScope(c, experienceId, deps, auth.userId);
    const policy = await getPolicy();
    const waiver = await getWaiverForMember(c.env.DB, experienceId, auth.userId);
    const accessEvents = await listAccessEventsForMember(c.env.DB, experienceId, auth.userId);

    let companyId: string | null;
    let companyTitle: string | null;
    let waiversSigned = 0;
    let revenueCents = 0;
    if (scope.kind === "company") {
      companyId = scope.companyId;
      companyTitle = scope.companyTitle;
      waiversSigned = await countWaiversSigned(c.env.DB, scope.companyId);
      const disputes = await listDisputesForCompany(c.env.DB, scope.companyId);
      revenueCents = protectedRevenueCents(disputes);
    } else {
      companyId = null;
      companyTitle = null;
    }

    return c.json({
      day0: scope.kind === "day0",
      company_id: companyId,
      company_title: companyTitle,
      // Informational only — never gate Experience UI on it (Whop returns
      // "customer" for experience resources even for the owner).
      is_admin: access.access_level === "admin",
      policy: { version: policy.version, hash: policy.hash, title: policy.title, text: policy.text },
      waiver: waiver
        ? {
            status: waiver.status,
            accepted_at: waiver.accepted_at,
            policy_version: waiver.policy_version,
            membership_id: waiver.membership_id ?? "",
          }
        : null,
      access_events: accessEvents.map(accessEventToApi),
      stats: { waivers_signed: waiversSigned, protected_revenue_cents: revenueCents },
    });
  });

  app.post("/api/experience/:experienceId/waiver", async (c) => {
    const auth = await authenticate(c, deps);
    if (auth instanceof Response) return auth;
    const experienceId = c.req.param("experienceId");
    const access = await runCheckAccess(c, deps, auth.userId, experienceId);
    if (access instanceof Response) return access;
    if (!isExperienceAllowed(access)) return jsonError(403, { error: "forbidden" });
    const body = await readJsonBody(c);
    if (body?.accept !== true) return jsonError(400, { error: "invalid_waiver", message: "accept must be true." });
    const policy = await getPolicy();
    const policyVersion = typeof body?.policy_version === "string" ? body.policy_version : "";
    if (policyVersion !== policy.version) {
      return jsonError(400, { error: "invalid_policy_version", message: "policy_version does not match the current policy." });
    }
    const scope = await resolveExperienceScope(c, experienceId, deps, auth.userId);
    const companyId = scope.kind === "company" ? scope.companyId : null;

    // QA D-5: waiver POST is idempotent per (experience_id, user_id,
    // policy_version). A second accept of the same policy version
    // returns the existing signed waiver (200) instead of inserting a
    // duplicate row and a duplicate gate_accept event. A new policy
    // version still signs fresh. The Free-cap check below is skipped
    // for the already-signed member either way.
    const existingSigned = await getWaiverForMember(c.env.DB, experienceId, auth.userId);
    if (
      existingSigned &&
      existingSigned.status === "signed" &&
      existingSigned.policy_version === policy.version
    ) {
      return c.json({ ok: true, waiver: waiverToApi(existingSigned) }, 200);
    }

    // Free tier: 50 active members on the waiver gate. A member who
    // already signed is never blocked by the cap (re-sign is free).
    if (companyId) {
      const existing = existingSigned;
      if (!existing || existing.status !== "signed") {
        if (!(await canTrackNewMember(c.env.DB, companyId))) {
          return jsonError(402, { error: "tier_limit", upgrade: "pro" });
        }
      }
    }

    const profile = await memberProfile(c.env, auth.userId, deps.fetchFn ?? fetch);
    const now = nowIso();
    const waiver = await insertWaiver(c.env.DB, {
      id: newId("wv"),
      company_id: companyId,
      experience_id: experienceId,
      user_id: auth.userId,
      member_display: profile.display,
      member_email: profile.email,
      membership_id: null,
      policy_version: policy.version,
      policy_hash: policy.hash,
      status: "signed",
      accepted_at: now,
    }, now);
    // gate_accept access event: the acceptance itself is proof.
    await insertAccessEvent(c.env.DB, {
      id: newId("ae"),
      company_id: companyId,
      experience_id: experienceId,
      user_id: auth.userId,
      type: "gate_accept",
    });
    return c.json({ ok: true, waiver: waiverToApi(waiver) }, 201);
  });

  app.post("/api/experience/:experienceId/access", async (c) => {
    const auth = await authenticate(c, deps);
    if (auth instanceof Response) return auth;
    const experienceId = c.req.param("experienceId");
    const access = await runCheckAccess(c, deps, auth.userId, experienceId);
    if (access instanceof Response) return access;
    if (!isExperienceAllowed(access)) return jsonError(403, { error: "forbidden" });
    const body = await readJsonBody(c);
    const type = typeof body?.type === "string" ? body.type : "";
    if (!(ACCESS_TYPES as string[]).includes(type)) {
      return jsonError(400, { error: "invalid_access_type" });
    }
    const scope = await resolveExperienceScope(c, experienceId, deps, auth.userId);
    await insertAccessEvent(c.env.DB, {
      id: newId("ae"),
      company_id: scope.kind === "company" ? scope.companyId : null,
      experience_id: experienceId,
      user_id: auth.userId,
      type: type as AccessEventType,
    });
    return c.json({ ok: true });
  });

  // ---- Seller dashboard (admin only) -------------------------------------
  app.get("/api/dashboard/:companyId", async (c) => {
    const auth = await authenticate(c, deps);
    if (auth instanceof Response) return auth;
    const companyId = c.req.param("companyId");
    const access = await runCheckAccess(c, deps, auth.userId, companyId);
    if (access instanceof Response) return access;
    if (!isDashboardAdmin(access)) return jsonError(403, { error: "forbidden" });

    // Self-healing: an admin who reaches the dashboard before the install
    // webhook lands still gets a working view (title fills in later).
    let company = await getCompanyById(c.env.DB, companyId);
    if (!company) {
      company = await upsertCompany(c.env.DB, { id: companyId, slug: slugify(companyId), title: companyId });
    }
    // QA D-2: the effective plan, not the stored one — a paid
    // entitlement past its current_period_end reads as Free.
    const plan = await getCompanyPlan(c.env.DB, companyId);

    // Fresh-install activation: list the account's experiences and cache
    // every mapping the list returns (public hubs only — gated hubs link
    // when their first member joins via the member webhooks). Best-effort:
    // a failed list never blocks the load.
    const activation = await syncAccountExperiences(c.env, companyId, deps.fetchFn);

    const disputes = await listDisputesForCompany(c.env.DB, companyId);
    const alerts = await listAlertsForCompany(c.env.DB, companyId);
    const allWaivers = await listWaiversForCompany(c.env.DB, companyId);
    const settingsRow = await getAlertSettings(c.env.DB, companyId);

    const won = disputes.filter((d) => d.status === "won").length;
    const lost = disputes.filter((d) => d.status === "lost").length;
    const prevented = disputes.filter((d) => d.status === "prevented").length;

    return c.json({
      company: { id: company.id, title: company.title },
      protected_revenue_cents: protectedRevenueCents(disputes),
      dispute_win_rate: winRate(disputes),
      disputes_won: won,
      disputes_lost: lost,
      disputes_prevented: prevented,
      open_disputes: disputes
        .filter((d) => (OPEN_STATUSES as string[]).includes(d.status))
        .map(disputeRowToApi),
      alerts: alerts.slice(0, 50).map(disputeAlertRowToApi),
      waivers: allWaivers.slice(0, 20).map(waiverToApi),
      waivers_total: allWaivers.length,
      settings: publicAlertSettings(settingsRow, Boolean(c.env.TELEGRAM_BOT_TOKEN)),
      plan,
      limits: limitsFor(plan),
      activation: {
        synced: activation.synced,
        list_ok: activation.listOk,
        reason: activation.reason,
        listed_ids: activation.listedIds,
      },
    });
  });

  // ---- Alert settings (admin; save is Pro/Scale-gated) -------------------
  app.get("/api/dashboard/:companyId/settings", async (c) => {
    const auth = await authenticate(c, deps);
    if (auth instanceof Response) return auth;
    const companyId = c.req.param("companyId");
    const access = await runCheckAccess(c, deps, auth.userId, companyId);
    if (access instanceof Response) return access;
    if (!isDashboardAdmin(access)) return jsonError(403, { error: "forbidden" });
    const settingsRow = await getAlertSettings(c.env.DB, companyId);
    return c.json(publicAlertSettings(settingsRow, Boolean(c.env.TELEGRAM_BOT_TOKEN)));
  });

  app.post("/api/dashboard/:companyId/settings", async (c) => {
    const auth = await authenticate(c, deps);
    if (auth instanceof Response) return auth;
    const companyId = c.req.param("companyId");
    const access = await runCheckAccess(c, deps, auth.userId, companyId);
    if (access instanceof Response) return access;
    if (!isDashboardAdmin(access)) return jsonError(403, { error: "forbidden" });
    const plan = await getCompanyPlan(c.env.DB, companyId);
    if (!alertsAllowed(plan)) return jsonError(402, { error: "tier_limit", upgrade: "pro" });
    const body = await readJsonBody(c);
    if (!body) return jsonError(400, { error: "invalid_body" });
    try {
      const saved = await saveAlertSettings(c.env.DB, companyId, {
        discord_webhook_url:
          typeof body.discord_webhook_url === "string" ? body.discord_webhook_url : undefined,
        telegram_enabled: body.telegram_enabled === undefined ? undefined : body.telegram_enabled === true,
        alert_prefs: (body.alert_prefs as AlertPrefs | undefined) ?? undefined,
      });
      return c.json({
        ok: true,
        settings: publicAlertSettings(saved, Boolean(c.env.TELEGRAM_BOT_TOKEN)),
      });
    } catch (err) {
      if (err instanceof AlertSettingsError) {
        return jsonError(err.status, { error: "invalid_alert_settings", message: err.message });
      }
      throw err;
    }
  });

  // ---- Waiver log: search + paging, CSV export (Scale) -------------------
  app.get("/api/dashboard/:companyId/waivers", async (c) => {
    const auth = await authenticate(c, deps);
    if (auth instanceof Response) return auth;
    const companyId = c.req.param("companyId");
    const access = await runCheckAccess(c, deps, auth.userId, companyId);
    if (access instanceof Response) return access;
    if (!isDashboardAdmin(access)) return jsonError(403, { error: "forbidden" });
    const all = await listWaiversForCompany(c.env.DB, companyId);
    const search = (c.req.query("search") ?? "").trim().toLowerCase();
    const filtered = search
      ? all.filter(
          (w) =>
            w.member_display.toLowerCase().includes(search) ||
            w.member_email.toLowerCase().includes(search),
        )
      : all;
    const limitRaw = Number(c.req.query("limit") ?? "50");
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.floor(limitRaw), 1), 200) : 50;
    const offset = decodeCursor(c.req.query("cursor"));
    const page = filtered.slice(offset, offset + limit);
    const nextOffset = offset + page.length;
    return c.json({
      waivers: page.map(waiverToApi),
      next_cursor: nextOffset < filtered.length ? encodeCursor(nextOffset) : null,
      total: filtered.length,
    });
  });

  app.get("/api/dashboard/:companyId/waivers.csv", async (c) => {
    const auth = await authenticate(c, deps);
    if (auth instanceof Response) return auth;
    const companyId = c.req.param("companyId");
    const access = await runCheckAccess(c, deps, auth.userId, companyId);
    if (access instanceof Response) return access;
    if (!isDashboardAdmin(access)) return jsonError(403, { error: "forbidden" });
    const plan = await getCompanyPlan(c.env.DB, companyId);
    if (!csvAllowed(plan)) return jsonError(402, { error: "tier_limit", upgrade: "scale" });
    const all = await listWaiversForCompany(c.env.DB, companyId);
    const search = (c.req.query("search") ?? "").trim().toLowerCase();
    const rows = search
      ? all.filter(
          (w) =>
            w.member_display.toLowerCase().includes(search) ||
            w.member_email.toLowerCase().includes(search),
        )
      : all;
    const csvCell = (v: string | number | null): string => {
      let s = v === null || v === undefined ? "" : String(v);
      // QA D-6: neutralize CSV formula injection. Member-controlled
      // display/email values starting with =, +, -, @, tab, or
      // carriage return are prefixed with a single quote so a
      // spreadsheet opens them as text, never as a formula.
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const lines = [
      "id,user_id,member_display,member_email,membership_id,experience_id,policy_version,policy_hash,status,accepted_at,created_at",
      ...rows.map((w) =>
        [
          csvCell(w.id),
          csvCell(w.user_id),
          csvCell(w.member_display),
          csvCell(w.member_email),
          csvCell(w.membership_id),
          csvCell(w.experience_id),
          csvCell(w.policy_version),
          csvCell(w.policy_hash),
          csvCell(w.status),
          csvCell(w.accepted_at),
          csvCell(w.created_at),
        ].join(","),
      ),
    ];
    return new Response(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="chargeshield-waivers-${companyId}.csv"`,
      },
    });
  });

  // ---- Dispute detail / stage / submit / accept / packet -----------------
  async function loadDisputeForCompany(
    c: AppContext,
    companyId: string,
    disputeId: string,
  ): Promise<DisputeRow | Response> {
    const row = await getDispute(c.env.DB, disputeId);
    if (!row || row.company_id !== companyId) return jsonError(404, { error: "dispute_not_found" });
    return row;
  }

  function parseStagedEvidence(row: DisputeRow): Partial<DisputeEvidence> | null {
    if (!row.evidence_json) return null;
    try {
      const parsed: unknown = JSON.parse(row.evidence_json);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Partial<DisputeEvidence>;
      }
    } catch {
      // fall through
    }
    return null;
  }

  app.get("/api/dashboard/:companyId/disputes/:disputeId", async (c) => {
    const auth = await authenticate(c, deps);
    if (auth instanceof Response) return auth;
    const companyId = c.req.param("companyId");
    const disputeId = c.req.param("disputeId");
    const access = await runCheckAccess(c, deps, auth.userId, companyId);
    if (access instanceof Response) return access;
    if (!isDashboardAdmin(access)) return jsonError(403, { error: "forbidden" });
    const row = await loadDisputeForCompany(c, companyId, disputeId);
    if (row instanceof Response) return row;
    // The buyer's signed waiver, if one exists (null is still usable —
    // the packet renders without it).
    const allWaivers = await listWaiversForCompany(c.env.DB, companyId);
    const waiver =
      allWaivers.find((w) => row.buyer_user_id !== null && w.user_id === row.buyer_user_id && w.status === "signed") ??
      allWaivers.find((w) => row.buyer_email !== null && w.member_email.toLowerCase() === row.buyer_email.toLowerCase() && w.status === "signed") ??
      null;
    return c.json({
      dispute: disputeRowToApi(row),
      evidence: parseStagedEvidence(row),
      waiver: waiver ? waiverToApi(waiver) : null,
    });
  });

  /** Shared guard for stage/submit/accept: admin + dispute + Pro/Scale. */
  async function guardDisputeAction(
    c: AppContext,
    companyId: string,
    disputeId: string,
  ): Promise<{ row: DisputeRow } | Response> {
    const auth = await authenticate(c, deps);
    if (auth instanceof Response) return auth;
    const access = await runCheckAccess(c, deps, auth.userId, companyId);
    if (access instanceof Response) return access;
    if (!isDashboardAdmin(access)) return jsonError(403, { error: "forbidden" });
    const plan = await getCompanyPlan(c.env.DB, companyId);
    if (!canUploadEvidence(plan)) return jsonError(402, { error: "tier_limit", upgrade: "pro" });
    const row = await loadDisputeForCompany(c, companyId, disputeId);
    if (row instanceof Response) return row;
    return { row };
  }

  /** Persist a normalized Whop dispute back to D1, preserving staged evidence. */
  async function persistWhopDispute(
    db: D1Database,
    companyId: string,
    normalized: ReturnType<typeof normalizeDispute>,
    rawJson: string | null,
    stagedEvidenceJson: string | null,
  ): Promise<DisputeRow> {
    const existing = await getDispute(db, normalized.id);
    const row: DisputeRow = {
      id: normalized.id,
      company_id: companyId,
      buyer_user_id: normalized.buyer?.user_id ?? existing?.buyer_user_id ?? null,
      buyer_name: normalized.buyer?.name ?? existing?.buyer_name ?? null,
      buyer_email: normalized.buyer?.email ?? existing?.buyer_email ?? null,
      amount_cents: normalized.amount,
      currency: normalized.currency,
      fee_cents: normalized.fee,
      reason: normalized.reason,
      reason_code: normalized.reason_code,
      status: normalized.status,
      evidence_due_at: normalized.evidence_due_at,
      evidence_editable: normalized.evidence_editable ? 1 : 0,
      evidence_locked_reason: normalized.evidence_locked_reason,
      evidence_submitted_at: normalized.evidence_submitted_at,
      acceptable: normalized.acceptable ? 1 : 0,
      payment_id: normalized.payment?.id ?? existing?.payment_id ?? null,
      product_id: normalized.product_id,
      variant_id: normalized.variant_id,
      evidence_json: stagedEvidenceJson ?? existing?.evidence_json ?? null,
      created_at: normalized.created_at || existing?.created_at || nowIso(),
      updated_at: normalized.updated_at || nowIso(),
      raw_json: rawJson ?? existing?.raw_json ?? null,
    };
    return upsertDispute(db, row);
  }

  function whopErrorToResponse(err: unknown): Response | null {
    if (err instanceof WhopNotConfigured) {
      return jsonError(503, { error: "whop_not_configured", message: "Whop API key is not configured." });
    }
    if (err instanceof WhopApiError) {
      return jsonError(err.status, { error: "whop_error", message: err.message });
    }
    return null;
  }

  app.post("/api/dashboard/:companyId/disputes/:disputeId/stage", async (c) => {
    const companyId = c.req.param("companyId");
    const disputeId = c.req.param("disputeId");
    const guarded = await guardDisputeAction(c, companyId, disputeId);
    if (guarded instanceof Response) return guarded;
    const { row } = guarded;
    if (row.evidence_editable === 0) {
      return jsonError(400, { error: "evidence_locked", message: "This dispute's evidence can no longer be edited." });
    }
    const body = await readJsonBody(c);
    const evidence = parseEvidenceBody(body);
    if (!evidence || Object.keys(evidence).length === 0) {
      return jsonError(400, { error: "invalid_evidence", message: "Provide at least one evidence field." });
    }
    try {
      const normalized = await patchDisputeEvidence(c.env, disputeId, evidence, deps.fetchFn);
      const saved = await persistWhopDispute(
        c.env.DB,
        companyId,
        normalized,
        row.raw_json,
        JSON.stringify(evidence),
      );
      return c.json({ ok: true, dispute: disputeRowToApi(saved) });
    } catch (err) {
      const resp = whopErrorToResponse(err);
      if (resp) return resp;
      throw err;
    }
  });

  app.post("/api/dashboard/:companyId/disputes/:disputeId/submit", async (c) => {
    const companyId = c.req.param("companyId");
    const disputeId = c.req.param("disputeId");
    const guarded = await guardDisputeAction(c, companyId, disputeId);
    if (guarded instanceof Response) return guarded;
    const { row } = guarded;
    try {
      const normalized = await submitDisputeToWhop(c.env, disputeId, deps.fetchFn);
      const saved = await persistWhopDispute(c.env.DB, companyId, normalized, row.raw_json, row.evidence_json);
      return c.json({ ok: true, dispute: disputeRowToApi(saved) });
    } catch (err) {
      const resp = whopErrorToResponse(err);
      if (resp) return resp;
      throw err;
    }
  });

  app.post("/api/dashboard/:companyId/disputes/:disputeId/accept", async (c) => {
    const companyId = c.req.param("companyId");
    const disputeId = c.req.param("disputeId");
    const guarded = await guardDisputeAction(c, companyId, disputeId);
    if (guarded instanceof Response) return guarded;
    const { row } = guarded;
    if (row.acceptable === 0) {
      return jsonError(400, { error: "not_acceptable", message: "This dispute cannot be conceded." });
    }
    try {
      const normalized = await acceptDisputeOnWhop(c.env, disputeId, deps.fetchFn);
      const saved = await persistWhopDispute(c.env.DB, companyId, normalized, row.raw_json, row.evidence_json);
      return c.json({ ok: true, dispute: disputeRowToApi(saved) });
    } catch (err) {
      const resp = whopErrorToResponse(err);
      if (resp) return resp;
      throw err;
    }
  });

  // QA D-3: expose the evidence-upload endpoint (validation doc §2:
  // POST /disputes/{id}/upload_evidence, ≤10 docs, 10 MB each,
  // 25 MB total; pdf/json/jpeg/png/webp). Same admin + Pro/Scale
  // guard as stage/submit/accept; returns {ok:true, dispute}. The
  // live Whop path is unverified until the Whop app exists (no API
  // key yet); the route's auth/gating/validation are covered by a
  // mocked-fetch test.
  app.post("/api/dashboard/:companyId/disputes/:disputeId/upload_evidence", async (c) => {
    const companyId = c.req.param("companyId");
    const disputeId = c.req.param("disputeId");
    const guarded = await guardDisputeAction(c, companyId, disputeId);
    if (guarded instanceof Response) return guarded;
    const { row } = guarded;
    if (row.evidence_editable === 0) {
      return jsonError(400, { error: "evidence_locked", message: "This dispute's evidence can no longer be edited." });
    }
    let form: FormData;
    try {
      form = await c.req.formData();
    } catch {
      return jsonError(400, { error: "invalid_evidence", message: "Send evidence documents as multipart form data." });
    }
    const parts = form.getAll("documents");
    const files: UploadEvidenceFile[] = [];
    for (const part of parts) {
      if (typeof part === "string") {
        return jsonError(400, { error: "invalid_evidence", message: "Evidence documents must be files, not text fields." });
      }
      files.push({
        name: part.name || "evidence",
        type: part.type,
        size: part.size,
        bytes: await part.arrayBuffer(),
      });
    }
    try {
      const normalized = await uploadDisputeEvidence(c.env, disputeId, files, deps.fetchFn);
      const saved = await persistWhopDispute(c.env.DB, companyId, normalized, row.raw_json, row.evidence_json);
      return c.json({ ok: true, dispute: disputeRowToApi(saved) });
    } catch (err) {
      if (err instanceof UploadEvidenceError) {
        return jsonError(400, { error: "invalid_evidence", message: err.message });
      }
      const resp = whopErrorToResponse(err);
      if (resp) return resp;
      throw err;
    }
  });

  app.get("/api/dashboard/:companyId/disputes/:disputeId/packet", async (c) => {
    const auth = await authenticate(c, deps);
    if (auth instanceof Response) return auth;
    const companyId = c.req.param("companyId");
    const disputeId = c.req.param("disputeId");
    const access = await runCheckAccess(c, deps, auth.userId, companyId);
    if (access instanceof Response) return access;
    if (!isDashboardAdmin(access)) return jsonError(403, { error: "forbidden" });
    const row = await loadDisputeForCompany(c, companyId, disputeId);
    if (row instanceof Response) return row;
    // Free: 1 sample packet preview; Pro/Scale unlimited.
    if (!(await canPreviewPacket(c.env.DB, companyId))) {
      return jsonError(402, { error: "tier_limit", upgrade: "pro" });
    }
    const allWaivers = await listWaiversForCompany(c.env.DB, companyId);
    const waiver =
      allWaivers.find((w) => row.buyer_user_id !== null && w.user_id === row.buyer_user_id && w.status === "signed") ??
      allWaivers.find((w) => row.buyer_email !== null && w.member_email.toLowerCase() === row.buyer_email.toLowerCase() && w.status === "signed") ??
      null;
    const events = row.buyer_user_id
      ? await listAccessEventsForBuyer(c.env.DB, companyId, row.buyer_user_id)
      : [];
    const packet = await buildPacket(row, waiver, events);
    await incrementPacketUsage(c.env.DB, companyId);
    if (c.req.query("format") === "html") {
      return new Response(renderPacketHtml(packet), {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }
    return c.json(packet);
  });

  // ---- Checkout (admin only) ----------------------------------------------
  app.post("/api/checkout", async (c) => {
    const auth = await authenticate(c, deps);
    if (auth instanceof Response) return auth;
    const body = await readJsonBody(c);
    const plan = typeof body?.plan === "string" ? body.plan : "";
    const companyId = typeof body?.company_id === "string" ? body.company_id : "";
    if ((plan !== "pro" && plan !== "scale") || !companyId) {
      return jsonError(400, { error: "invalid_checkout" });
    }
    const access = await runCheckAccess(c, deps, auth.userId, companyId);
    if (access instanceof Response) return access;
    if (!isDashboardAdmin(access)) return jsonError(403, { error: "forbidden" });
    const billing: BillingPeriod = body?.billing === "annual" ? "annual" : "monthly";
    try {
      const result = await createCheckoutConfiguration(
        c.env,
        { plan: plan as Plan, companyId, billing },
        deps.fetchFn ?? fetch,
      );
      return c.json(result);
    } catch (err) {
      if (err instanceof BillingNotConfigured) {
        return jsonError(503, { error: "checkout_not_configured", message: "Checkout is not configured for this app yet." });
      }
      if (err instanceof CheckoutError) {
        return jsonError(err.status, { error: "checkout_failed", message: err.message });
      }
      throw err;
    }
  });

  // ---- Webhooks (HMAC only, no JWT) ----------------------------------------
  app.post("/api/webhooks/whop", async (c) => {
    const rawBody = await c.req.text();
    const headers = {
      get: (name: string): string | null => c.req.header(name) ?? null,
    };
    const waitUntil = getWaitUntil(c);
    const result = await handleWebhook(c.env, rawBody, headers, {
      waitUntil,
      fetchFn: deps.fetchFn,
    });
    return Response.json(result.body, { status: result.status });
  });

  // ---- Unmatched /api/* → JSON 404 (never the SPA) -------------------------
  app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));

  // ---- SPA fallback: everything else is a static asset ---------------------
  app.get("*", async (c) => {
    try {
      const res = await c.env.ASSETS.fetch(c.req.raw);
      return res;
    } catch {
      return c.text("Not found", 404);
    }
  });

  return app;
}

/** waitUntil when an ExecutionContext exists; undefined otherwise.
 * `c.executionCtx` THROWS when there is none (e.g. Hono `app.request` in
 * tests), so the access must be guarded — never read it bare. */
function getWaitUntil(c: AppContext): ((p: Promise<unknown>) => void) | undefined {
  try {
    const ctx = c.executionCtx as { waitUntil?: (p: Promise<unknown>) => void } | undefined;
    return ctx?.waitUntil?.bind(ctx);
  } catch {
    return undefined;
  }
}

// Default export for wrangler (src/worker.ts is the entrypoint).
export default createApp();
