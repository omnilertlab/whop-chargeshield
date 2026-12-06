// QA fix regressions (QA Report 2026-12-06, FAIL list): D-1..D-6, V-1, V-2.
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
import { makeHarness, req, reqJson, seedTwoCompanies, whopDisputePayload } from "./helpers";
import { getPolicy } from "../src/server/policy";
import { signWebhookPayload } from "../src/server/webhooks";
import { seedDispute, seedWaiver } from "./fake-d1";

const SECRET = "ws_test_secret";

async function sendWebhook(
  h: ReturnType<typeof makeHarness>,
  type: string,
  data: Record<string, unknown>,
  webhookId = `msg_qa_${Math.random().toString(36).slice(2, 8)}`,
): Promise<number> {
  const rawBody = JSON.stringify({ id: "evt_qa", type, api_version: "v1", account_id: "biz_A", data });
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = await signWebhookPayload(SECRET, webhookId, ts, rawBody);
  const res = await h.app.request("/api/webhooks/whop", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "webhook-id": webhookId,
      "webhook-timestamp": ts,
      "webhook-signature": `v1,${sig}`,
    },
    body: rawBody,
  }, h.env);
  return res.status;
}

async function seedEntitlement(
  h: ReturnType<typeof makeHarness>,
  plan: string,
  currentPeriodEnd: string | null,
): Promise<void> {
  await h.db
    .prepare(
      "INSERT INTO entitlements (company_id, plan, checkout_configuration_id, receipt_id, current_period_end, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind("biz_A", plan, "cc_1", "rcpt_1", currentPeriodEnd, new Date().toISOString())
    .run();
}

describe("QA D-1: no scheduled deadline reminders", () => {
  it("alert_prefs has no deadline_reminder_hours: old field is dropped on save and GET", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    const saved = await reqJson(h, "POST", "/api/dashboard/biz_A/settings", {
      token: "tok_admin",
      body: {
        alert_prefs: {
          dispute_alerts_enabled: true,
          dispute_created_enabled: true,
          deadline_reminder_hours: [72, 24, 6],
        },
      },
    });
    expect(saved.status).toBe(200);
    const prefs = (saved.body as { settings: { alert_prefs: Record<string, unknown> } }).settings.alert_prefs;
    expect(prefs).toEqual({ dispute_alerts_enabled: true, dispute_created_enabled: true });
    expect("deadline_reminder_hours" in prefs).toBe(false);
    const fetched = await reqJson(h, "GET", "/api/dashboard/biz_A/settings", { token: "tok_admin" });
    expect((fetched.body as { alert_prefs: Record<string, unknown> }).alert_prefs).toEqual({
      dispute_alerts_enabled: true,
      dispute_created_enabled: true,
    });
    // A legacy stored prefs_json carrying the old field is tolerated and dropped on read.
    await h.db
      .prepare("UPDATE alert_settings SET prefs_json = ? WHERE company_id = ?")
      .bind(
        JSON.stringify({ dispute_alerts_enabled: false, dispute_created_enabled: true, deadline_reminder_hours: [48] }),
        "biz_A",
      )
      .run();
    const legacy = await reqJson(h, "GET", "/api/dashboard/biz_A/settings", { token: "tok_admin" });
    expect((legacy.body as { alert_prefs: Record<string, unknown> }).alert_prefs).toEqual({
      dispute_alerts_enabled: false,
      dispute_created_enabled: true,
    });
  });
});

describe("QA D-2: entitlement expiry", () => {
  it("expired entitlement (period end in the past) reads as Free on the dashboard and gates settings", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    await seedEntitlement(h, "pro", "2020-01-01T00:00:00.000Z");
    const dash = await reqJson(h, "GET", "/api/dashboard/biz_A", { token: "tok_admin" });
    expect(dash.status).toBe(200);
    expect((dash.body as { plan: string }).plan).toBe("free");
    const save = await reqJson(h, "POST", "/api/dashboard/biz_A/settings", {
      token: "tok_admin",
      body: { alert_prefs: { dispute_alerts_enabled: true, dispute_created_enabled: true } },
    });
    expect(save.status).toBe(402);
  });

  it("active entitlement (period end in the future) keeps its plan", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    await seedEntitlement(h, "pro", "2999-01-01T00:00:00.000Z");
    const dash = await reqJson(h, "GET", "/api/dashboard/biz_A", { token: "tok_admin" });
    expect((dash.body as { plan: string }).plan).toBe("pro");
  });

  it("membership.updated with cancel_at_period_end records the period end; a past period end then reads as Free", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    await seedEntitlement(h, "pro", "2999-01-01T00:00:00.000Z");
    expect(
      await sendWebhook(h, "membership.updated", {
        id: "mem_1",
        user_id: "user_1",
        status: "active",
        cancel_at_period_end: true,
        current_period_end: "2020-06-01T00:00:00.000Z",
      }),
    ).toBe(200);
    const ent = (await h.db.prepare("SELECT * FROM entitlements WHERE company_id = ?").bind("biz_A").first()) as {
      current_period_end: string;
    };
    expect(ent.current_period_end).toBe("2020-06-01T00:00:00.000Z");
    const dash = await reqJson(h, "GET", "/api/dashboard/biz_A", { token: "tok_admin" });
    expect((dash.body as { plan: string }).plan).toBe("free");
  });

  it("payment.canceled with a past period end downgrades to Free; without a period end it does not shorten the paid period", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    await seedEntitlement(h, "pro", "2999-01-01T00:00:00.000Z");
    expect(await sendWebhook(h, "payment.canceled", { id: "pay_9" })).toBe(200);
    let dash = await reqJson(h, "GET", "/api/dashboard/biz_A", { token: "tok_admin" });
    expect((dash.body as { plan: string }).plan).toBe("pro");
    expect(
      await sendWebhook(h, "payment.canceled", { id: "pay_10", current_period_end: "2020-01-01T00:00:00.000Z" }),
    ).toBe(200);
    dash = await reqJson(h, "GET", "/api/dashboard/biz_A", { token: "tok_admin" });
    expect((dash.body as { plan: string }).plan).toBe("free");
  });

  it("membership.updated with status canceled ends the entitlement at the payload period end", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    await seedEntitlement(h, "scale", "2999-01-01T00:00:00.000Z");
    expect(
      await sendWebhook(h, "membership.updated", {
        id: "mem_2",
        user_id: "user_1",
        status: "canceled",
        current_period_end: "2020-03-01T00:00:00.000Z",
      }),
    ).toBe(200);
    const dash = await reqJson(h, "GET", "/api/dashboard/biz_A", { token: "tok_admin" });
    expect((dash.body as { plan: string }).plan).toBe("free");
  });
});

describe("QA D-3: upload_evidence route", () => {
  it("Pro company uploads via the route with a mocked Whop client and gets {ok, dispute}", async () => {
    const h = makeHarness({ apiKey: "whop_test_key" });
    await seedTwoCompanies(h.db, "pro");
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A" });
    h.fetchImpl = async (url: string) => {
      expect(url).toContain("/disputes/dspt_1/upload_evidence");
      return new Response(JSON.stringify(whopDisputePayload({ status: "under_review" })), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };
    const form = new FormData();
    form.append("documents", new File([new Uint8Array([37, 80, 68, 70])], "evidence.pdf", { type: "application/pdf" }));
    const res = await h.app.request("/api/dashboard/biz_A/disputes/dspt_1/upload_evidence", {
      method: "POST",
      headers: { "x-whop-user-token": "tok_admin" },
      body: form,
    }, h.env);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; dispute: { id: string } };
    expect(body.ok).toBe(true);
    expect(body.dispute.id).toBe("dspt_1");
  });

  it("Free company gets 402 and a bad MIME gets 400 without calling Whop", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "free");
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A" });
    const form = new FormData();
    form.append("documents", new File(["x"], "evidence.pdf", { type: "application/pdf" }));
    const freeRes = await h.app.request("/api/dashboard/biz_A/disputes/dspt_1/upload_evidence", {
      method: "POST",
      headers: { "x-whop-user-token": "tok_admin" },
      body: form,
    }, h.env);
    expect(freeRes.status).toBe(402);
    expect(h.fetchCalls).toHaveLength(0);

    const hPro = makeHarness();
    await seedTwoCompanies(hPro.db, "pro");
    await seedDispute(hPro.db, { id: "dspt_1", company_id: "biz_A" });
    const badForm = new FormData();
    badForm.append("documents", new File(["x"], "evil.exe", { type: "application/x-msdownload" }));
    const badRes = await hPro.app.request("/api/dashboard/biz_A/disputes/dspt_1/upload_evidence", {
      method: "POST",
      headers: { "x-whop-user-token": "tok_admin" },
      body: badForm,
    }, hPro.env);
    expect(badRes.status).toBe(400);
    expect(hPro.fetchCalls).toHaveLength(0);
  });
});

describe("QA D-4: waiver membership_id backfill", () => {
  it("membership.updated backfills data.id (mem_...) onto the user's waivers; member.created does not (mber_ is not a membership)", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    await seedWaiver(h.db, { id: "wv_mem", company_id: "biz_A", user_id: "user_1", membership_id: null });
    expect(
      await sendWebhook(h, "member.created", {
        id: "mber_9",
        user: { id: "user_1", name: "Member One" },
        status: "joined",
      }),
    ).toBe(200);
    let row = (await h.db.prepare("SELECT * FROM waivers WHERE id = ?").bind("wv_mem").first()) as {
      membership_id: string | null;
    };
    expect(row.membership_id).toBeNull();
    expect(
      await sendWebhook(h, "membership.updated", {
        id: "mem_9",
        user_id: "user_1",
        member_id: "mber_9",
        status: "active",
        current_period_end: "2999-01-01T00:00:00.000Z",
      }),
    ).toBe(200);
    row = (await h.db.prepare("SELECT * FROM waivers WHERE id = ?").bind("wv_mem").first()) as {
      membership_id: string | null;
    };
    expect(row.membership_id).toBe("mem_9");
  });
});

describe("QA D-5: idempotent waiver POST", () => {
  it("a second accept of the same policy version returns the existing waiver (200), no duplicate row or gate_accept", async () => {
    const h = makeHarness();
    const policy = await getPolicy();
    const first = await reqJson(h, "POST", "/api/experience/exp_1/waiver", {
      token: "tok_user",
      body: { accept: true, policy_version: policy.version },
    });
    expect(first.status).toBe(201);
    const firstWaiver = (first.body as { waiver: Record<string, unknown> }).waiver;
    const second = await reqJson(h, "POST", "/api/experience/exp_1/waiver", {
      token: "tok_user",
      body: { accept: true, policy_version: policy.version },
    });
    expect(second.status).toBe(200);
    expect((second.body as { waiver: Record<string, unknown> }).waiver.id).toBe(firstWaiver.id);
    expect(h.db.rows("waivers")).toHaveLength(1);
    expect(h.db.rows("access_events").filter((e) => e.type === "gate_accept")).toHaveLength(1);
  });
});

describe("QA D-6: CSV formula injection", () => {
  it("member-controlled values starting with =, +, -, @ are neutralized with a leading single quote", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "scale");
    await seedWaiver(h.db, {
      id: "wv_evil1",
      company_id: "biz_A",
      member_display: '=HYPERLINK("http://evil.example","click")',
      member_email: "one@example.com",
    });
    await seedWaiver(h.db, {
      id: "wv_evil2",
      company_id: "biz_A",
      member_display: "@SUM(A1:A10)",
      member_email: "-foo@example.com",
    });
    const res = await req(h, "GET", "/api/dashboard/biz_A/waivers.csv", { token: "tok_admin" });
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain("\"'=HYPERLINK");
    expect(text).toContain("\"'@SUM(A1:A10)\"");
    expect(text).toContain("\"'-foo@example.com\"");
    expect(text).not.toContain(',"=HYPERLINK');
    expect(text).not.toContain(',"@SUM');
  });
});

describe("QA item 7 / CRO fix #3: security headers", () => {
  it("HSTS (staged max-age) + nosniff are present on /health, /api 404, the SPA shell, and webhook replies", async () => {
    const h = makeHarness();
    const health = await h.app.request("/health", {}, h.env);
    expect(health.status).toBe(200);
    expect(health.headers.get("Strict-Transport-Security")).toBe("max-age=86400");
    expect(health.headers.get("X-Content-Type-Options")).toBe("nosniff");

    const nope = await h.app.request("/api/nope", {}, h.env);
    expect(nope.status).toBe(404);
    expect(nope.headers.get("Strict-Transport-Security")).toBe("max-age=86400");
    expect(nope.headers.get("X-Content-Type-Options")).toBe("nosniff");

    // SPA fallback serves a raw Response from ASSETS.fetch — the headers
    // must survive that path too, not just c.json() routes.
    const spa = await h.app.request("/", {}, h.env);
    expect(spa.status).toBe(200);
    expect(spa.headers.get("Strict-Transport-Security")).toBe("max-age=86400");
    expect(spa.headers.get("X-Content-Type-Options")).toBe("nosniff");

    // Webhook route returns a raw Response.json — same requirement.
    const hook = await h.app.request("/api/webhooks/whop", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    }, h.env);
    expect(hook.status).toBeGreaterThanOrEqual(400);
    expect(hook.headers.get("Strict-Transport-Security")).toBe("max-age=86400");
    expect(hook.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});

describe("QA V-1/V-2: client copy + reduced motion", () => {
  function clientFiles(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) out.push(...clientFiles(full));
      else if (/\.(ts|tsx|css)$/.test(entry)) out.push(full);
    }
    return out;
  }

  it("no em dash remains anywhere under src/client", () => {
    const files = clientFiles(join(TEST_DIR, "..", "src", "client"));
    expect(files.length).toBeGreaterThan(0);
    const offenders = files.filter((f) => readFileSync(f, "utf8").includes("—"));
    expect(offenders).toEqual([]);
  });

  it("styles.css has a prefers-reduced-motion fallback disabling animations/transitions", () => {
    const css = readFileSync(join(__dirname, "..", "src", "client", "styles.css"), "utf8");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("animation-duration: 0.01ms");
    expect(css).toContain("transition-duration: 0.01ms");
  });
});
