// Webhook HMAC + replay window + idempotency + event handling.
import { describe, expect, it } from "vitest";
import { makeHarness, reqJson, seedTwoCompanies, whopDisputePayload } from "./helpers";
import { signWebhookPayload } from "../src/server/webhooks";

const SECRET = "ws_test_secret";

async function sendWebhook(
  h: ReturnType<typeof makeHarness>,
  opts: {
    rawBody?: string;
    webhookId?: string;
    timestamp?: string;
    signature?: string | null;
    secret?: string;
  } = {},
): Promise<{ status: number; body: Record<string, unknown> }> {
  const rawBody = opts.rawBody ?? JSON.stringify({ id: "evt_1", type: "dispute.created", api_version: "v1", account_id: "biz_A", data: whopDisputePayload() });
  const webhookId = opts.webhookId ?? "msg_1";
  const ts = opts.timestamp ?? String(Math.floor(Date.now() / 1000));
  const sig =
    opts.signature === null
      ? null
      : (opts.signature ?? (await signWebhookPayload(opts.secret ?? SECRET, webhookId, ts, rawBody)));
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "webhook-id": webhookId,
    "webhook-timestamp": ts,
  };
  if (sig) headers["webhook-signature"] = `v1,${sig}`;
  const res = await h.app.request("/api/webhooks/whop", {
    method: "POST",
    headers,
    body: rawBody,
  }, h.env);
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

describe("webhook verification", () => {
  it("valid signature → 200 and the dispute row is upserted in cents", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    const { status, body } = await sendWebhook(h);
    expect(status).toBe(200);
    expect(body.received).toBe(true);
    const row = (await h.db.prepare("SELECT * FROM disputes WHERE id = ?").bind("dspt_1").first()) as {
      amount_cents: number;
      fee_cents: number;
      company_id: string;
      status: string;
    };
    expect(row.amount_cents).toBe(5000); // Whop 50 whole units → 5000 cents
    expect(row.fee_cents).toBe(1500);
    expect(row.company_id).toBe("biz_A");
    expect(row.status).toBe("needs_response");
  });

  it("bad signature → 401 and nothing is stored", async () => {
    const h = makeHarness();
    const { status, body } = await sendWebhook(h, { signature: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=" });
    expect(status).toBe(401);
    expect((body as { reason?: string }).reason).toBe("bad_signature");
    expect(h.db.rows("disputes")).toHaveLength(0);
  });

  it("stale timestamp (>5 min) → 401", async () => {
    const h = makeHarness();
    const stale = String(Math.floor(Date.now() / 1000) - 301);
    const { status, body } = await sendWebhook(h, { timestamp: stale });
    expect(status).toBe(401);
    expect((body as { reason?: string }).reason).toBe("stale_timestamp");
  });

  it("same webhook-id twice → second is a duplicate, one dispute row", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    const first = await sendWebhook(h);
    expect(first.status).toBe(200);
    const second = await sendWebhook(h);
    expect(second.status).toBe(200);
    expect(second.body.duplicate).toBe(true);
    expect(h.db.rows("disputes")).toHaveLength(1);
    expect(h.db.rows("webhook_receipts")).toHaveLength(1);
  });

  it("missing secret → 503 webhook_not_configured", async () => {
    const h = makeHarness({ webhookSecret: undefined });
    // makeHarness defaults the secret; clear it on the env directly.
    (h.env as { WHOP_WEBHOOK_SECRET?: string }).WHOP_WEBHOOK_SECRET = undefined;
    const { status, body } = await sendWebhook(h);
    expect(status).toBe(503);
    expect(body.error).toBe("webhook_not_configured");
  });

  it("non-v1 api_version → 200, receipt stored, event ignored", async () => {
    const h = makeHarness();
    const { status, body } = await sendWebhook(h, {
      rawBody: JSON.stringify({ id: "evt_9", type: "dispute.created", api_version: "v2", account_id: "biz_A", data: whopDisputePayload() }),
    });
    expect(status).toBe(200);
    expect(body.ignored).toBe(true);
    expect(h.db.rows("disputes")).toHaveLength(0);
  });

  it("dispute.updated changes status without duplicating the row", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    await sendWebhook(h, { webhookId: "msg_1" });
    const updated = await sendWebhook(h, {
      webhookId: "msg_2",
      rawBody: JSON.stringify({
        id: "evt_2",
        type: "dispute.updated",
        api_version: "v1",
        account_id: "biz_A",
        data: whopDisputePayload({ status: "under_review" }),
      }),
    });
    expect(updated.status).toBe(200);
    expect(h.db.rows("disputes")).toHaveLength(1);
    const row = (await h.db.prepare("SELECT * FROM disputes WHERE id = ?").bind("dspt_1").first()) as {
      status: string;
    };
    expect(row.status).toBe("under_review");
  });

  it("dispute_alert.created upserts an alert row (cents)", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    const { status } = await sendWebhook(h, {
      webhookId: "msg_alert",
      rawBody: JSON.stringify({
        id: "evt_a",
        type: "dispute_alert.created",
        api_version: "v1",
        account_id: "biz_A",
        data: {
          id: "dspa_1",
          type: "early_fraud_warning",
          source: "ethoca",
          reason: "fraudulent",
          amount: 29,
          currency: "usd",
          card_brand: "mastercard",
          fee: 29,
          auto_refunded: false,
          payment_id: "pay_9",
          product_id: "prod_1",
          reported_at: "2026-12-06T09:00:00.000Z",
          transaction_at: "2026-12-06T08:00:00.000Z",
          account_id: "biz_A",
        },
      }),
    });
    expect(status).toBe(200);
    const row = (await h.db.prepare("SELECT * FROM dispute_alerts WHERE id = ?").bind("dspa_1").first()) as {
      amount_cents: number;
      fee_cents: number;
      type: string;
      source: string;
    };
    expect(row.amount_cents).toBe(2900);
    expect(row.fee_cents).toBe(2900);
    expect(row.type).toBe("early_fraud_warning");
    expect(row.source).toBe("ethoca");
  });

  it("payment.succeeded with pro metadata fulfills the entitlement + plan", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    const { status } = await sendWebhook(h, {
      webhookId: "msg_pay",
      rawBody: JSON.stringify({
        id: "evt_p",
        type: "payment.succeeded",
        api_version: "v1",
        account_id: "biz_A",
        data: {
          id: "pay_2",
          receipt_id: "rcpt_1",
          checkout_configuration_id: "cc_1",
          metadata: { plan: "pro", company_id: "biz_A" },
        },
      }),
    });
    expect(status).toBe(200);
    const company = (await h.db.prepare("SELECT * FROM companies WHERE id = ?").bind("biz_A").first()) as {
      plan: string;
    };
    expect(company.plan).toBe("pro");
    const ent = (await h.db.prepare("SELECT * FROM entitlements WHERE company_id = ?").bind("biz_A").first()) as {
      plan: string;
      receipt_id: string;
    };
    expect(ent.plan).toBe("pro");
    expect(ent.receipt_id).toBe("rcpt_1");
  });

  it("app_installation.created upserts the company", async () => {
    const h = makeHarness();
    const { status } = await sendWebhook(h, {
      webhookId: "msg_install",
      rawBody: JSON.stringify({
        id: "evt_i",
        type: "app_installation.created",
        api_version: "v1",
        account_id: "biz_C",
        data: { account: { title: "Company C" } },
      }),
    });
    expect(status).toBe(200);
    const company = (await h.db.prepare("SELECT * FROM companies WHERE id = ?").bind("biz_C").first()) as {
      title: string;
      plan: string;
    };
    expect(company.title).toBe("Company C");
    expect(company.plan).toBe("free");
  });

  it("Free company gets NO dispute alerts (no fetch calls on dispute.created)", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db, "free");
    await sendWebhook(h);
    expect(h.fetchCalls).toHaveLength(0);
  });

  it("dashboard shows the synced dispute in open_disputes", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    await sendWebhook(h);
    const dash = await reqJson(h, "GET", "/api/dashboard/biz_A", { token: "tok_admin" });
    expect(dash.status).toBe(200);
    const open = (dash.body as { open_disputes: { id: string; amount: number }[] }).open_disputes;
    expect(open).toHaveLength(1);
    expect(open[0]?.id).toBe("dspt_1");
    expect(open[0]?.amount).toBe(5000);
  });

  it("a failed processing run removes the receipt so Whop's retry is not dropped as a duplicate", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    const realDb = h.db;
    // Throw only on the dispute upsert; every other statement works.
    const throwingDb = {
      prepare(sql: string) {
        const stmt = realDb.prepare(sql);
        if (sql.startsWith("INSERT OR REPLACE INTO disputes")) {
          const boom = async (): Promise<never> => {
            throw new Error("boom");
          };
          return { bind: () => ({ run: boom, all: boom, first: boom }) };
        }
        return stmt;
      },
    };
    h.env.DB = throwingDb as unknown as D1Database;
    const failed = await sendWebhook(h);
    expect(failed.status).toBe(500);
    expect((failed.body as { error: string }).error).toBe("webhook_processing_failed");
    // Receipt removed: the retry with the SAME webhook-id is not a duplicate.
    expect(h.db.rows("webhook_receipts")).toHaveLength(0);
    expect(h.db.rows("disputes")).toHaveLength(0);
    h.env.DB = realDb as unknown as D1Database;
    const retried = await sendWebhook(h);
    expect(retried.status).toBe(200);
    expect((retried.body as { duplicate?: boolean }).duplicate).toBeUndefined();
    expect(h.db.rows("disputes")).toHaveLength(1);
  });
});
