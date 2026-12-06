// Tier enforcement: Free caps, Pro/Scale gates, alert gating.
import { describe, expect, it } from "vitest";
import { makeHarness, req, reqJson, seedTwoCompanies, whopDisputePayload } from "./helpers";
import { getPolicy } from "../src/server/policy";
import { signWebhookPayload } from "../src/server/webhooks";
import { seedDispute, seedWaiver } from "./fake-d1";

const SECRET = "ws_test_secret";

async function sendDisputeCreated(h: ReturnType<typeof makeHarness>, webhookId = "msg_t1"): Promise<number> {
  const rawBody = JSON.stringify({
    id: "evt_t",
    type: "dispute.created",
    api_version: "v1",
    account_id: "biz_A",
    data: whopDisputePayload(),
  });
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

describe("tier caps and gates", () => {
  it("Free waiver gate caps at 50 active members; the 51st gets 402, re-sign is free", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "free");
    await h.db
      .prepare("INSERT INTO experiences (id, company_id, title, created_at) VALUES (?, ?, ?, ?)")
      .bind("exp_1", "biz_A", "Hub", new Date().toISOString())
      .run();
    // 49 other members + user_1 already signed = 50 distinct members.
    for (let i = 0; i < 49; i++) {
      await seedWaiver(h.db, { id: `wv_cap${i}`, company_id: "biz_A", user_id: `cap_user_${i}` });
    }
    await seedWaiver(h.db, { id: "wv_user1", company_id: "biz_A", user_id: "user_1", experience_id: "exp_1" });
    const policy = await getPolicy();
    // user_1 re-signs: already counted, never blocked by the cap.
    const reSign = await reqJson(h, "POST", "/api/experience/exp_1/waiver", {
      token: "tok_user",
      body: { accept: true, policy_version: policy.version },
    });
    expect(reSign.status).toBe(201);
    // user_2 would be the 51st distinct member → 402.
    const fiftyFirst = await reqJson(h, "POST", "/api/experience/exp_1/waiver", {
      token: "tok_user2",
      body: { accept: true, policy_version: policy.version },
    });
    expect(fiftyFirst.status).toBe(402);
    expect((fiftyFirst.body as { error: string }).error).toBe("tier_limit");
  });

  it("Free packet preview works once, then 402s", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "free");
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A" });
    const first = await reqJson(h, "GET", "/api/dashboard/biz_A/disputes/dspt_1/packet", { token: "tok_admin" });
    expect(first.status).toBe(200);
    expect((first.body as { dispute: { id: string } }).dispute.id).toBe("dspt_1");
    const second = await reqJson(h, "GET", "/api/dashboard/biz_A/disputes/dspt_1/packet", { token: "tok_admin" });
    expect(second.status).toBe(402);
    expect((second.body as { error: string }).error).toBe("tier_limit");
  });

  it("Pro packet previews are unlimited", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A" });
    for (let i = 0; i < 3; i++) {
      const r = await reqJson(h, "GET", "/api/dashboard/biz_A/disputes/dspt_1/packet", { token: "tok_admin" });
      expect(r.status).toBe(200);
    }
  });

  it("CSV export is Scale-only: Free and Pro get 402, Scale gets 200", async () => {
    for (const plan of ["free", "pro"] as const) {
      const h = makeHarness();
      await seedTwoCompanies(h.db, plan);
      const r = await req(h, "GET", "/api/dashboard/biz_A/waivers.csv", { token: "tok_admin" });
      expect(r.status).toBe(402);
    }
    const h = makeHarness();
    await seedTwoCompanies(h.db, "scale");
    await seedWaiver(h.db, { id: "wv_csv", company_id: "biz_A", member_display: 'Quoted "Name"', member_email: "q@example.com" });
    const res = await req(h, "GET", "/api/dashboard/biz_A/waivers.csv", { token: "tok_admin" });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    const text = await res.text();
    expect(text.split("\n")[0]).toBe(
      "id,user_id,member_display,member_email,membership_id,experience_id,policy_version,policy_hash,status,accepted_at,created_at",
    );
    expect(text).toContain('"Quoted ""Name"""');
  });

  it("stage/submit/accept are Pro/Scale-only: Free gets 402", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "free");
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A" });
    for (const action of ["stage", "submit", "accept"]) {
      const r = await reqJson(h, "POST", `/api/dashboard/biz_A/disputes/dspt_1/${action}`, {
        token: "tok_admin",
        body: action === "stage" ? { evidence: { notes: "x" } } : undefined,
      });
      expect(r.status).toBe(402);
    }
  });

  it("settings POST is Pro/Scale-gated; GET round-trips stored alert_prefs", async () => {
    const hFree = makeHarness();
    await seedTwoCompanies(hFree.db, "free");
    const freeSave = await reqJson(hFree, "POST", "/api/dashboard/biz_A/settings", {
      token: "tok_admin",
      body: { alert_prefs: { dispute_alerts_enabled: true, dispute_created_enabled: true, deadline_reminder_hours: [72, 24, 6] } },
    });
    expect(freeSave.status).toBe(402);

    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    const saved = await reqJson(h, "POST", "/api/dashboard/biz_A/settings", {
      token: "tok_admin",
      body: {
        discord_webhook_url: "https://discord.com/api/webhooks/123/abc",
        alert_prefs: { dispute_alerts_enabled: false, dispute_created_enabled: true, deadline_reminder_hours: [48, 12] },
      },
    });
    expect(saved.status).toBe(200);
    const settings = (saved.body as { settings: Record<string, unknown> }).settings;
    expect(settings.discord_webhook_set).toBe(true);
    expect(settings.alert_prefs).toEqual({
      dispute_alerts_enabled: false,
      dispute_created_enabled: true,
      deadline_reminder_hours: [48, 12],
    });
    // The webhook URL itself is never echoed back.
    expect(JSON.stringify(saved.body)).not.toContain("discord.com/api/webhooks/123");

    const fetched = await reqJson(h, "GET", "/api/dashboard/biz_A/settings", { token: "tok_admin" });
    expect(fetched.status).toBe(200);
    expect((fetched.body as { alert_prefs: unknown }).alert_prefs).toEqual({
      dispute_alerts_enabled: false,
      dispute_created_enabled: true,
      deadline_reminder_hours: [48, 12],
    });
    // Dashboard response carries the same settings block.
    const dash = await reqJson(h, "GET", "/api/dashboard/biz_A", { token: "tok_admin" });
    expect((dash.body as { settings: { alert_prefs: unknown } }).settings.alert_prefs).toEqual({
      dispute_alerts_enabled: false,
      dispute_created_enabled: true,
      deadline_reminder_hours: [48, 12],
    });
  });

  it("settings POST rejects a non-Discord webhook URL", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    const r = await reqJson(h, "POST", "/api/dashboard/biz_A/settings", {
      token: "tok_admin",
      body: { discord_webhook_url: "https://evil.example.com/hook" },
    });
    expect(r.status).toBe(400);
  });

  it("Pro company with a Discord webhook gets an alert POST on dispute.created", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    await h.db
      .prepare(
        "INSERT INTO alert_settings (company_id, discord_webhook_url, telegram_enabled, prefs_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .bind(
        "biz_A",
        "https://discord.com/api/webhooks/123/abc",
        0,
        JSON.stringify({ dispute_alerts_enabled: true, dispute_created_enabled: true, deadline_reminder_hours: [72, 24, 6] }),
        new Date().toISOString(),
        new Date().toISOString(),
      )
      .run();
    // Telegram disabled (telegram_enabled 0 + no bot token) → only Discord.
    h.fetchImpl = async () => new Response("ok", { status: 200 });
    const status = await sendDisputeCreated(h);
    expect(status).toBe(200);
    const discordCalls = h.fetchCalls.filter((c) => c.url.startsWith("https://discord.com/api/webhooks/"));
    expect(discordCalls).toHaveLength(1);
    expect(h.fetchCalls.filter((c) => c.url.includes("api.telegram.org"))).toHaveLength(0);
  });

  it("dispute_created alert is skipped when dispute_created_enabled is false", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    await h.db
      .prepare(
        "INSERT INTO alert_settings (company_id, discord_webhook_url, telegram_enabled, prefs_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .bind(
        "biz_A",
        "https://discord.com/api/webhooks/123/abc",
        0,
        JSON.stringify({ dispute_alerts_enabled: true, dispute_created_enabled: false, deadline_reminder_hours: [72] }),
        new Date().toISOString(),
        new Date().toISOString(),
      )
      .run();
    h.fetchImpl = async () => new Response("ok", { status: 200 });
    expect(await sendDisputeCreated(h)).toBe(200);
    expect(h.fetchCalls).toHaveLength(0);
  });
});
