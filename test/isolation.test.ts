// Cross-company isolation: no company ever sees another's disputes,
// waivers, alerts, or packet.
import { describe, expect, it } from "vitest";
import { makeHarness, reqJson, seedTwoCompanies } from "./helpers";
import { seedDispute, seedWaiver } from "./fake-d1";

describe("cross-company isolation", () => {
  it("dashboard A sees only A's disputes, waivers, and counts", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    await seedDispute(h.db, { id: "dspt_A", company_id: "biz_A", status: "needs_response" });
    await seedDispute(h.db, { id: "dspt_B", company_id: "biz_B", status: "needs_response" });
    await seedDispute(h.db, { id: "dspt_A_won", company_id: "biz_A", status: "won", amount_cents: 12000 });
    await seedWaiver(h.db, { id: "wv_A", company_id: "biz_A", user_id: "user_1", member_display: "Alice A" });
    await seedWaiver(h.db, { id: "wv_B", company_id: "biz_B", user_id: "user_2", member_display: "Bob B" });

    const dash = await reqJson(h, "GET", "/api/dashboard/biz_A", { token: "tok_admin" });
    expect(dash.status).toBe(200);
    const body = dash.body as {
      open_disputes: { id: string }[];
      waivers: { id: string }[];
      waivers_total: number;
      disputes_won: number;
      protected_revenue_cents: number;
    };
    expect(body.open_disputes.map((d) => d.id)).toEqual(["dspt_A"]);
    expect(body.waivers.map((w) => w.id)).toEqual(["wv_A"]);
    expect(body.waivers_total).toBe(1);
    expect(body.disputes_won).toBe(1);
    expect(body.protected_revenue_cents).toBe(12000);
  });

  it("dispute detail 404s for another company's dispute", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    await seedDispute(h.db, { id: "dspt_B", company_id: "biz_B" });
    const r = await reqJson(h, "GET", "/api/dashboard/biz_A/disputes/dspt_B", { token: "tok_admin" });
    expect(r.status).toBe(404);
    expect((r.body as { error: string }).error).toBe("dispute_not_found");
  });

  it("waiver search matches only this company's members (name or email, case-insensitive)", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    await seedWaiver(h.db, { id: "wv_1", company_id: "biz_A", member_display: "Alice Anderson", member_email: "alice@example.com" });
    await seedWaiver(h.db, { id: "wv_2", company_id: "biz_A", member_display: "Bob Brown", member_email: "bob@example.com" });
    await seedWaiver(h.db, { id: "wv_3", company_id: "biz_B", member_display: "Alice Anderson", member_email: "alice@example.com" });

    const byName = await reqJson(h, "GET", "/api/dashboard/biz_A/waivers?search=ALICE", { token: "tok_admin" });
    expect(byName.status).toBe(200);
    const byNameBody = byName.body as { waivers: { id: string }[]; total: number };
    expect(byNameBody.total).toBe(1);
    expect(byNameBody.waivers[0]?.id).toBe("wv_1");

    const byEmail = await reqJson(h, "GET", "/api/dashboard/biz_A/waivers?search=bob@example", { token: "tok_admin" });
    expect((byEmail.body as { total: number }).total).toBe(1);

    const all = await reqJson(h, "GET", "/api/dashboard/biz_A/waivers", { token: "tok_admin" });
    expect((all.body as { total: number }).total).toBe(2);
  });

  it("waiver paging cursors walk the full list without repeats", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    for (let i = 0; i < 5; i++) {
      await seedWaiver(h.db, { id: `wv_p${i}`, company_id: "biz_A", user_id: `user_p${i}`, member_display: `P${i}` });
    }
    const seen: string[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < 3; page++) {
      const qs = cursor ? `?limit=2&cursor=${encodeURIComponent(cursor)}` : "?limit=2";
      const r = await reqJson(h, "GET", `/api/dashboard/biz_A/waivers${qs}`, { token: "tok_admin" });
      const body = r.body as { waivers: { id: string }[]; next_cursor: string | null; total: number };
      expect(body.total).toBe(5);
      seen.push(...body.waivers.map((w) => w.id));
      cursor = body.next_cursor;
      if (!cursor) break;
    }
    expect(new Set(seen).size).toBe(5);
    expect(cursor).toBeNull();
  });

  it("non-admin cannot open another company's dashboard", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    // tok_user has no admin access to biz_A in the stub.
    const r = await reqJson(h, "GET", "/api/dashboard/biz_A", { token: "tok_user" });
    expect(r.status).toBe(403);
  });

  it("?company_id= is only trusted when the caller has access to that company", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    // tok_user has access to exp_1 but NO access to biz_B: the param is
    // ignored, the experience stays Day-0, and no mapping row is written.
    const untrusted = await reqJson(h, "GET", "/api/experience/exp_1?company_id=biz_B", { token: "tok_user" });
    expect(untrusted.status).toBe(200);
    expect(untrusted.body.day0).toBe(true);
    expect(untrusted.body.company_id).toBeNull();
    const noRow = await h.db.prepare("SELECT * FROM experiences WHERE id = ?").bind("exp_1").first();
    expect(noRow).toBeNull();
    // tok_admin IS admin of biz_B: the param resolves the company.
    const trusted = await reqJson(h, "GET", "/api/experience/exp_1?company_id=biz_B", { token: "tok_admin" });
    expect(trusted.status).toBe(200);
    expect(trusted.body.day0).toBe(false);
    expect(trusted.body.company_id).toBe("biz_B");
  });
});
