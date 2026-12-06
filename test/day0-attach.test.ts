// Day-0 attach: unmapped hub rows move to the company on the first
// member webhook carrying experience_id + account_id.
import { describe, expect, it } from "vitest";
import { makeHarness, reqJson, seedTwoCompanies } from "./helpers";
import { signWebhookPayload } from "../src/server/webhooks";
import { seedWaiver } from "./fake-d1";

const SECRET = "ws_test_secret";

async function sendWebhook(
  h: ReturnType<typeof makeHarness>,
  event: Record<string, unknown>,
  webhookId = "msg_1",
  timestamp?: string,
): Promise<{ status: number; body: Record<string, unknown> }> {
  const rawBody = JSON.stringify(event);
  const ts = timestamp ?? String(Math.floor(Date.now() / 1000));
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
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

describe("Day-0 attach on member webhook", () => {
  it("waiver + access events signed Day-0 attach to the company on member.created", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    // Member signs + views the gate while the hub is unmapped.
    await seedWaiver(h.db, {
      id: "wv_day0",
      company_id: null,
      experience_id: "exp_9",
      user_id: "user_1",
      member_display: "Member One",
    });
    await h.db
      .prepare("INSERT INTO access_events (id, company_id, experience_id, user_id, type, at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind("ae_day0", null, "exp_9", "user_1", "gate_view", new Date().toISOString(), new Date().toISOString())
      .run();

    const { status } = await sendWebhook(h, {
      id: "evt_1",
      type: "member.created",
      api_version: "v1",
      account_id: "biz_A",
      data: { experience_id: "exp_9", user_id: "user_1" },
    });
    expect(status).toBe(200);

    const waiver = (await h.db.prepare("SELECT * FROM waivers WHERE id = ?").bind("wv_day0").first()) as {
      company_id: string | null;
    };
    expect(waiver.company_id).toBe("biz_A");
    const event = (await h.db.prepare("SELECT * FROM access_events WHERE id = ?").bind("ae_day0").first()) as {
      company_id: string | null;
    };
    expect(event.company_id).toBe("biz_A");
    const exp = (await h.db.prepare("SELECT * FROM experiences WHERE id = ?").bind("exp_9").first()) as {
      company_id: string;
    };
    expect(exp.company_id).toBe("biz_A");

    // The attached waiver now shows in the dashboard.
    const dash = await reqJson(h, "GET", "/api/dashboard/biz_A", { token: "tok_admin" });
    expect(dash.status).toBe(200);
    expect((dash.body as { waivers_total: number }).waivers_total).toBe(1);
  });

  it("membership.updated with an experience_id also attaches Day-0 rows", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    await seedWaiver(h.db, {
      id: "wv_day0b",
      company_id: null,
      experience_id: "exp_10",
      user_id: "user_2",
    });
    const { status } = await sendWebhook(h, {
      id: "evt_2",
      type: "membership.updated",
      api_version: "v1",
      account_id: "biz_A",
      data: { experience_id: "exp_10", user_id: "user_2" },
    });
    expect(status).toBe(200);
    const waiver = (await h.db.prepare("SELECT * FROM waivers WHERE id = ?").bind("wv_day0b").first()) as {
      company_id: string | null;
    };
    expect(waiver.company_id).toBe("biz_A");
  });

  it("a pending Day-0 waiver is dropped when a signed company waiver exists", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    await h.db
      .prepare("INSERT INTO experiences (id, company_id, title, created_at) VALUES (?, ?, ?, ?)")
      .bind("exp_11", "biz_A", "Hub", new Date().toISOString())
      .run();
    // Signed company waiver already exists for this member+experience.
    await seedWaiver(h.db, {
      id: "wv_signed",
      company_id: "biz_A",
      experience_id: "exp_11",
      user_id: "user_1",
      status: "signed",
    });
    // A stale pending Day-0 row for the same member+experience.
    await seedWaiver(h.db, {
      id: "wv_pending_day0",
      company_id: null,
      experience_id: "exp_11",
      user_id: "user_1",
      status: "pending",
    });
    const { status } = await sendWebhook(h, {
      id: "evt_3",
      type: "member.updated",
      api_version: "v1",
      account_id: "biz_A",
      data: { experience_id: "exp_11", user_id: "user_1" },
    });
    expect(status).toBe(200);
    const dropped = await h.db.prepare("SELECT * FROM waivers WHERE id = ?").bind("wv_pending_day0").first();
    expect(dropped).toBeNull();
    const kept = await h.db.prepare("SELECT * FROM waivers WHERE id = ?").bind("wv_signed").first();
    expect(kept).not.toBeNull();
  });
});
