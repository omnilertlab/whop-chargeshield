// Shared test harness: Hono app with stubbed auth / access / fetch.
import { createApp, type AppDeps } from "../src/worker";
import type { Env } from "../src/server/env";
import { FakeD1, seedCompany } from "./fake-d1";

export interface TestFetchCall {
  url: string;
  init: RequestInit | undefined;
}

export interface Harness {
  app: ReturnType<typeof createApp>;
  db: FakeD1;
  env: Env;
  fetchCalls: TestFetchCall[];
  /** Override the fetch stub per test (default: 404 for everything). */
  fetchImpl: (url: string, init?: RequestInit) => Promise<Response>;
  /** Users the token stub recognises. */
  tokens: Record<string, string>;
}

const DEFAULT_TOKENS: Record<string, string> = {
  tok_admin: "admin_1",
  tok_user: "user_1",
  tok_user2: "user_2",
  tok_stranger: "stranger",
};

/**
 * checkAccess stub: admin_1 is admin of biz_A only; user_1/user_2/admin_1
 * have customer access to exp_1/exp_2; everyone else has no access.
 * Mirrors Whop: experience resources return "customer" even for the owner.
 */
export function stubCheckAccess(
  _env: Env,
  userId: string,
  resourceId: string,
): Promise<{ has_access: boolean; access_level: "customer" | "admin" | "no_access" }> {
  if (resourceId.startsWith("biz_")) {
    if (resourceId === "biz_A" && userId === "admin_1") {
      return Promise.resolve({ has_access: true, access_level: "admin" as const });
    }
    if (resourceId === "biz_B" && userId === "admin_1") {
      return Promise.resolve({ has_access: true, access_level: "admin" as const });
    }
    return Promise.resolve({ has_access: false, access_level: "no_access" as const });
  }
  // Experience resources.
  if (resourceId.startsWith("exp_")) {
    if (userId === "stranger") {
      return Promise.resolve({ has_access: false, access_level: "no_access" as const });
    }
    return Promise.resolve({ has_access: true, access_level: "customer" as const });
  }
  return Promise.resolve({ has_access: false, access_level: "no_access" as const });
}

export function makeHarness(opts: { plan?: string; webhookSecret?: string; apiKey?: string } = {}): Harness {
  const db = new FakeD1();
  const fetchCalls: TestFetchCall[] = [];
  const harness: Harness = {
    app: null as unknown as ReturnType<typeof createApp>,
    db,
    env: null as unknown as Env,
    fetchCalls,
    fetchImpl: async () => new Response("not found", { status: 404 }),
    tokens: { ...DEFAULT_TOKENS },
  };
  const fetchFn = (async (url: string, init?: RequestInit): Promise<Response> => {
    fetchCalls.push({ url, init });
    return harness.fetchImpl(url, init);
  }) as typeof fetch;
  const env = {
    DB: db as unknown as D1Database,
    ASSETS: {
      fetch: async () =>
        new Response("<!doctype html><html><body>spa</body></html>", {
          headers: { "Content-Type": "text/html" },
        }),
    } as unknown as Fetcher,
    WHOP_APP_ID: "app_test",
    WHOP_API_KEY: opts.apiKey,
    WHOP_WEBHOOK_SECRET: opts.webhookSecret ?? "ws_test_secret",
    WHOP_API_VERSION_DATE: "2026-12-04-3",
    WHOP_JWKS_URL: "https://api.whop.com/.well-known/jwks.json",
    WHOP_API_BASE: "https://api.whop.com/api/v1",
  } as Env;
  harness.env = env;
  const deps: AppDeps = {
    verifyUserToken: async (token: string) => {
      const userId = harness.tokens[token];
      if (!userId) throw new Error("unauthorized");
      return { userId };
    },
    checkAccess: stubCheckAccess,
    fetchFn,
  };
  harness.app = createApp(deps);
  return harness;
}

/** Seed biz_A (default plan free) + biz_B for isolation tests. */
export async function seedTwoCompanies(db: FakeD1, planA = "free", planB = "free"): Promise<void> {
  await seedCompany(db, { id: "biz_A", slug: "company-a", title: "Company A", plan: planA });
  await seedCompany(db, { id: "biz_B", slug: "company-b", title: "Company B", plan: planB });
}

export async function req(
  harness: Harness,
  method: string,
  path: string,
  opts: { token?: string; body?: unknown } = {},
): Promise<Response> {
  const headers: Record<string, string> = {};
  if (opts.token) headers["x-whop-user-token"] = opts.token;
  const init: RequestInit = { method, headers };
  if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(opts.body);
  }
  return harness.app.request(path, init, harness.env);
}

export async function reqJson<T = Record<string, unknown>>(
  harness: Harness,
  method: string,
  path: string,
  opts: { token?: string; body?: unknown } = {},
): Promise<{ status: number; body: T }> {
  const res = await req(harness, method, path, opts);
  const text = await res.text();
  let body: T;
  try {
    body = JSON.parse(text) as T;
  } catch {
    body = text as unknown as T;
  }
  return { status: res.status, body };
}

/** Minimal Whop Dispute payload (whole-unit amounts) for webhook/client tests. */
export function whopDisputePayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "dspt_1",
    status: "needs_response",
    amount: 50,
    currency: "usd",
    fee: 15,
    reason: "fraudulent",
    reason_code: "10.4",
    evidence_due_at: "2026-12-20T00:00:00.000Z",
    evidence_editable: true,
    evidence_locked_reason: null,
    evidence_submitted_at: null,
    acceptable: true,
    buyer: { user_id: "user_1", member_id: "mem_1", name: "Member One", username: "memberone", email: "one@example.com" },
    payment: { id: "pay_1", amount: 50, card_brand: "visa", card_last4: "4242", processor: "stripe" },
    product_id: "prod_1",
    variant_id: "plan_1",
    created_at: "2026-12-06T10:00:00.000Z",
    updated_at: "2026-12-06T10:00:00.000Z",
    account_id: "biz_A",
    ...overrides,
  };
}
