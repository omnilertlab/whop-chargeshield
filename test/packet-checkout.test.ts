// Evidence packet contents + dashboard counts + checkout behaviour.
import { describe, expect, it } from "vitest";
import { makeHarness, req, reqJson, seedTwoCompanies } from "./helpers";
import { seedDispute, seedWaiver } from "./fake-d1";
import { buildPacket, renderPacketHtml } from "../src/server/packet";
import type { DisputeRow } from "../src/server/types";

function packetRow(overrides: Partial<DisputeRow> = {}): DisputeRow {
  const now = new Date().toISOString();
  return {
    id: "dspt_1",
    company_id: "biz_A",
    buyer_user_id: "user_1",
    buyer_name: "Member One",
    buyer_email: "one@example.com",
    amount_cents: 5000,
    currency: "usd",
    fee_cents: 1500,
    reason: "fraudulent",
    reason_code: "10.4",
    status: "needs_response",
    evidence_due_at: "2026-12-20T00:00:00.000Z",
    evidence_editable: 1,
    evidence_locked_reason: null,
    evidence_submitted_at: null,
    acceptable: 1,
    payment_id: "pay_1",
    product_id: "prod_1",
    variant_id: "plan_1",
    evidence_json: null,
    created_at: now,
    updated_at: now,
    raw_json: JSON.stringify({
      payment: { id: "pay_1", amount: 50, card_brand: "visa", card_last4: "4242", processor: "stripe" },
      buyer: { user_id: "user_1", name: "Member One", email: "one@example.com" },
    }),
    ...overrides,
  };
}

describe("evidence packet", () => {
  it("packet JSON has the explicit billing + terms inner shapes", async () => {
    const packet = await buildPacket(
      packetRow(),
      {
        id: "wv_1",
        company_id: "biz_A",
        experience_id: "exp_1",
        user_id: "user_1",
        member_display: "Member One",
        member_email: "one@example.com",
        membership_id: "mem_1",
        policy_version: "1.0.0",
        policy_hash: "abc123",
        status: "signed",
        accepted_at: "2026-12-06T10:00:00.000Z",
        created_at: "2026-12-06T10:00:00.000Z",
      },
      [
        { id: "ae_1", company_id: "biz_A", experience_id: "exp_1", user_id: "user_1", type: "gate_view", at: "2026-12-06T09:00:00.000Z", created_at: "2026-12-06T09:00:00.000Z" },
        { id: "ae_2", company_id: "biz_A", experience_id: "exp_1", user_id: "user_1", type: "gate_accept", at: "2026-12-06T09:01:00.000Z", created_at: "2026-12-06T09:01:00.000Z" },
      ],
    );
    expect(packet.dispute.id).toBe("dspt_1");
    expect(packet.dispute.amount).toBe(5000);
    expect(packet.waiver?.member_display).toBe("Member One");
    expect(packet.access_events.map((e) => e.type)).toEqual(["gate_view", "gate_accept"]);
    expect(packet.billing).toEqual({
      amount_cents: 5000,
      paid_at: null, // Whop's Dispute object carries no payment timestamp.
      payment_id: "pay_1",
      card_brand: "visa",
      card_last4: "4242",
      processor: "stripe",
    });
    expect(packet.terms.policy_version).toBe("1.0.0");
    expect(packet.terms.policy_hash).toBe("abc123");
    expect(packet.terms.text).toContain("REFUND POLICY");
    expect(packet.terms.refund_policy_disclosure).toContain("7 days");
    expect(packet.terms.cancellation_policy_disclosure).toContain("Cancel anytime");
    expect(packet.policy.version).toBe("1.0.0");
    expect(packet.policy.hash).toHaveLength(64);
  });

  it("packet without a waiver still builds (waiver null, terms fall back to current policy)", async () => {
    const packet = await buildPacket(packetRow(), null, []);
    expect(packet.waiver).toBeNull();
    expect(packet.access_events).toEqual([]);
    expect(packet.terms.policy_version).toBe("1.0.0");
    expect(packet.terms.policy_hash).toBe(packet.policy.hash);
  });

  it("HTML packet is a printable document with all five sections", async () => {
    const packet = await buildPacket(packetRow(), null, []);
    const html = renderPacketHtml(packet);
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("ChargeShield evidence packet");
    expect(html).toContain("1. Dispute summary");
    expect(html).toContain("2. Signed waiver");
    expect(html).toContain("3. Access-activity proof");
    expect(html).toContain("4. Billing receipt");
    expect(html).toContain("5. Terms");
    expect(html).toContain("No signed waiver on file");
    expect(html).toContain("@media print");
  });

  it("GET packet?format=html returns text/html; JSON by default", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A" });
    const htmlRes = await req(h, "GET", "/api/dashboard/biz_A/disputes/dspt_1/packet?format=html", { token: "tok_admin" });
    expect(htmlRes.status).toBe(200);
    expect(htmlRes.headers.get("Content-Type")).toContain("text/html");
    expect(await htmlRes.text()).toContain("ChargeShield evidence packet");
    const jsonRes = await reqJson(h, "GET", "/api/dashboard/biz_A/disputes/dspt_1/packet", { token: "tok_admin" });
    expect(jsonRes.status).toBe(200);
    expect((jsonRes.body as { billing: { amount_cents: number } }).billing.amount_cents).toBe(5000);
  });

  it("packet includes the buyer's waiver + access events from the dashboard flow", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "pro");
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A", buyer_user_id: "user_1", buyer_email: "one@example.com" });
    await seedWaiver(h.db, { id: "wv_1", company_id: "biz_A", user_id: "user_1", member_display: "Member One" });
    await h.db
      .prepare("INSERT INTO access_events (id, company_id, experience_id, user_id, type, at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind("ae_1", "biz_A", "exp_1", "user_1", "content_access", "2026-12-06T09:30:00.000Z", "2026-12-06T09:30:00.000Z")
      .run();
    const r = await reqJson(h, "GET", "/api/dashboard/biz_A/disputes/dspt_1/packet", { token: "tok_admin" });
    expect(r.status).toBe(200);
    const body = r.body as { waiver: { id: string } | null; access_events: { type: string }[] };
    expect(body.waiver?.id).toBe("wv_1");
    expect(body.access_events.map((e) => e.type)).toEqual(["content_access"]);
  });
});

describe("dashboard counts and win rate", () => {
  it("win rate is (won+prevented)/resolved, null with no resolved disputes", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    const empty = await reqJson(h, "GET", "/api/dashboard/biz_A", { token: "tok_admin" });
    expect((empty.body as { dispute_win_rate: number | null }).dispute_win_rate).toBeNull();
    expect((empty.body as { disputes_won: number }).disputes_won).toBe(0);

    await seedDispute(h.db, { id: "d_w1", company_id: "biz_A", status: "won", amount_cents: 5000 });
    await seedDispute(h.db, { id: "d_w2", company_id: "biz_A", status: "won", amount_cents: 7000 });
    await seedDispute(h.db, { id: "d_l1", company_id: "biz_A", status: "lost", amount_cents: 9000 });
    await seedDispute(h.db, { id: "d_p1", company_id: "biz_A", status: "prevented", amount_cents: 3000 });
    await seedDispute(h.db, { id: "d_o1", company_id: "biz_A", status: "needs_response", amount_cents: 1000 });
    const dash = await reqJson(h, "GET", "/api/dashboard/biz_A", { token: "tok_admin" });
    const body = dash.body as {
      dispute_win_rate: number;
      disputes_won: number;
      disputes_lost: number;
      disputes_prevented: number;
      protected_revenue_cents: number;
      open_disputes: { id: string }[];
    };
    expect(body.disputes_won).toBe(2);
    expect(body.disputes_lost).toBe(1);
    expect(body.disputes_prevented).toBe(1);
    expect(body.dispute_win_rate).toBeCloseTo(0.75); // (2+1)/(2+1+1)
    expect(body.protected_revenue_cents).toBe(15000); // won 5000+7000 + prevented 3000
    expect(body.open_disputes.map((d) => d.id)).toEqual(["d_o1"]);
  });
});

describe("checkout endpoint", () => {
  it("without WHOP_API_KEY → 503 checkout_not_configured (never a crash)", async () => {
    const h = makeHarness(); // no apiKey
    await seedTwoCompanies(h.db);
    const r = await reqJson(h, "POST", "/api/checkout", {
      token: "tok_admin",
      body: { plan: "pro", company_id: "biz_A" },
    });
    expect(r.status).toBe(503);
    expect((r.body as { error: string }).error).toBe("checkout_not_configured");
  });

  it("with an API key it creates a checkout configuration (monthly $39, annual $390)", async () => {
    const h = makeHarness({ apiKey: "test_key" });
    await seedTwoCompanies(h.db);
    const seen: { url: string; body: string }[] = [];
    h.fetchImpl = async (url: string, init?: RequestInit) => {
      seen.push({ url, body: String(init?.body ?? "") });
      return Response.json({ id: "cc_9", plan: { id: "plan_9" } });
    };
    const monthly = await reqJson(h, "POST", "/api/checkout", {
      token: "tok_admin",
      body: { plan: "pro", company_id: "biz_A" },
    });
    expect(monthly.status).toBe(200);
    expect(monthly.body).toEqual({ checkout_configuration_id: "cc_9", plan_id: "plan_9" });
    const monthlyBody = JSON.parse(seen[0]?.body ?? "{}") as { variant: { initial_price: number }; metadata: Record<string, unknown> };
    expect(monthlyBody.variant.initial_price).toBe(3900);
    expect(monthlyBody.metadata).toEqual({ company_id: "biz_A", plan: "pro", billing: "monthly" });

    const annual = await reqJson(h, "POST", "/api/checkout", {
      token: "tok_admin",
      body: { plan: "scale", company_id: "biz_A", billing: "annual" },
    });
    expect(annual.status).toBe(200);
    const annualBody = JSON.parse(seen[1]?.body ?? "{}") as { variant: { initial_price: number } };
    expect(annualBody.variant.initial_price).toBe(99000);
  });

  it("free plan cannot be purchased; non-admin cannot check out", async () => {
    const h = makeHarness({ apiKey: "test_key" });
    await seedTwoCompanies(h.db);
    const free = await reqJson(h, "POST", "/api/checkout", {
      token: "tok_admin",
      body: { plan: "free", company_id: "biz_A" },
    });
    expect(free.status).toBe(400);
    const nonAdmin = await reqJson(h, "POST", "/api/checkout", {
      token: "tok_user",
      body: { plan: "pro", company_id: "biz_A" },
    });
    expect(nonAdmin.status).toBe(403);
  });
});
