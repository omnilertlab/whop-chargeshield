// Experience (Day-0) flow: gate → waiver → access events.
import { describe, expect, it } from "vitest";
import { makeHarness, reqJson, seedTwoCompanies } from "./helpers";
import { getPolicy } from "../src/server/policy";

describe("experience Day-0 flow", () => {
  it("GET unmapped experience is Day-0 safe: renders policy, no error", async () => {
    const h = makeHarness();
    const { status, body } = await reqJson(h, "GET", "/api/experience/exp_1", { token: "tok_user" });
    expect(status).toBe(200);
    expect(body.day0).toBe(true);
    expect(body.company_id).toBeNull();
    const policy = await getPolicy();
    expect((body.policy as { version: string }).version).toBe(policy.version);
    expect((body.policy as { hash: string }).hash).toBe(policy.hash);
    expect(body.waiver).toBeNull();
    expect(body.access_events).toEqual([]);
    expect((body.stats as { waivers_signed: number }).waivers_signed).toBe(0);
    expect((body.stats as { protected_revenue_cents: number }).protected_revenue_cents).toBe(0);
  });

  it("waiver POST signs, records gate_accept, and GET shows the waiver", async () => {
    const h = makeHarness();
    const policy = await getPolicy();
    const signed = await reqJson(h, "POST", "/api/experience/exp_1/waiver", {
      token: "tok_user",
      body: { accept: true, policy_version: policy.version },
    });
    expect(signed.status).toBe(201);
    expect((signed.body as { ok: boolean }).ok).toBe(true);
    const waiver = (signed.body as { waiver: Record<string, unknown> }).waiver;
    expect(waiver.status).toBe("signed");
    expect(waiver.policy_version).toBe(policy.version);
    expect(waiver.policy_hash).toBe(policy.hash);
    expect(waiver.company_id).toBe(""); // Day-0: no company yet

    const after = await reqJson(h, "GET", "/api/experience/exp_1", { token: "tok_user" });
    expect((after.body as { waiver: Record<string, unknown> | null }).waiver?.status).toBe("signed");
    const events = (after.body as { access_events: { type: string }[] }).access_events;
    expect(events.map((e) => e.type)).toContain("gate_accept");
  });

  it("access events record gate_view / page_view / content_access in order", async () => {
    const h = makeHarness();
    for (const type of ["gate_view", "page_view", "content_access"]) {
      const r = await reqJson(h, "POST", "/api/experience/exp_1/access", {
        token: "tok_user",
        body: { type },
      });
      expect(r.status).toBe(200);
    }
    const after = await reqJson(h, "GET", "/api/experience/exp_1", { token: "tok_user" });
    const events = (after.body as { access_events: { type: string }[] }).access_events;
    expect(events.map((e) => e.type)).toEqual(["gate_view", "page_view", "content_access"]);
  });

  it("waiver POST rejects accept=false and a stale policy_version", async () => {
    const h = makeHarness();
    const policy = await getPolicy();
    const noAccept = await reqJson(h, "POST", "/api/experience/exp_1/waiver", {
      token: "tok_user",
      body: { accept: false, policy_version: policy.version },
    });
    expect(noAccept.status).toBe(400);
    const stale = await reqJson(h, "POST", "/api/experience/exp_1/waiver", {
      token: "tok_user",
      body: { accept: true, policy_version: "0.0.1" },
    });
    expect(stale.status).toBe(400);
    expect((stale.body as { error: string }).error).toBe("invalid_policy_version");
  });

  it("access POST rejects an unknown type", async () => {
    const h = makeHarness();
    const r = await reqJson(h, "POST", "/api/experience/exp_1/access", {
      token: "tok_user",
      body: { type: "teleport" },
    });
    expect(r.status).toBe(400);
  });

  it("no token → 401; stranger (no access) → 403", async () => {
    const h = makeHarness();
    expect((await reqJson(h, "GET", "/api/experience/exp_1")).status).toBe(401);
    expect((await reqJson(h, "GET", "/api/experience/exp_1", { token: "tok_stranger" })).status).toBe(403);
  });

  it("mapped experience resolves its company and is_admin is informational", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    await h.db
      .prepare("INSERT INTO experiences (id, company_id, title, created_at) VALUES (?, ?, ?, ?)")
      .bind("exp_1", "biz_A", "Hub One", new Date().toISOString())
      .run();
    const { status, body } = await reqJson(h, "GET", "/api/experience/exp_1", { token: "tok_user" });
    expect(status).toBe(200);
    expect(body.day0).toBe(false);
    expect(body.company_id).toBe("biz_A");
    expect(body.company_title).toBe("Company A");
    // Whop returns "customer" for experience resources even for the owner.
    expect(body.is_admin).toBe(false);
  });

  it("GET /demo serves the SPA shell (client router mounts Demo)", async () => {
    const h = makeHarness();
    const res = await h.app.request("/demo", undefined, h.env);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("spa");
  });

  it("GET /health needs no auth", async () => {
    const h = makeHarness();
    const { status, body } = await reqJson(h, "GET", "/health");
    expect(status).toBe(200);
    expect((body as { ok: boolean }).ok).toBe(true);
    expect((body as { service: string }).service).toBe("chargeshield");
  });
});
