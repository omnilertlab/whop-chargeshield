// Whop Disputes API client (mocked fetch): stage / submit / accept,
// upload-evidence validation, and the worker actions built on them.
import { describe, expect, it } from "vitest";
import { makeHarness, reqJson, seedTwoCompanies, whopDisputePayload } from "./helpers";
import { seedDispute } from "./fake-d1";
import {
  validateUploadEvidenceFiles,
  type UploadEvidenceFile,
} from "../src/server/disputes";

/** Mock Whop API: PATCH echoes staged, submit → under_review, accept → lost. */
function whopMock() {
  return async (url: string, init?: RequestInit): Promise<Response> => {
    const method = init?.method ?? "GET";
    const path = new URL(url).pathname;
    const base = whopDisputePayload();
    if (path.endsWith("/submit")) {
      return Response.json({ ...base, status: "under_review", evidence_submitted_at: "2026-12-06T12:00:00.000Z" });
    }
    if (path.endsWith("/accept")) {
      return Response.json({ ...base, status: "lost" });
    }
    if (method === "PATCH") {
      return Response.json({ ...base, status: "needs_response" });
    }
    return Response.json(base);
  };
}

describe("dispute stage / submit / accept", () => {
  it("stage PATCHes Whop, stores the evidence, returns {ok:true, dispute} in cents", async () => {
    const h = makeHarness({ apiKey: "test_key" });
    await seedTwoCompanies(h.db, "pro");
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A" });
    h.fetchImpl = whopMock();
    const r = await reqJson(h, "POST", "/api/dashboard/biz_A/disputes/dspt_1/stage", {
      token: "tok_admin",
      body: { evidence: { customer_name: "Member One", notes: "Access log attached", refund_policy_disclosure: "7-day review" } },
    });
    expect(r.status).toBe(200);
    const body = r.body as { ok: boolean; dispute: { id: string; amount: number; fee: number } };
    expect(body.ok).toBe(true);
    expect(body.dispute.amount).toBe(5000);
    expect(body.dispute.fee).toBe(1500);
    const patchCall = h.fetchCalls.find((c) => (c.init?.method ?? "GET") === "PATCH");
    expect(patchCall).toBeDefined();
    expect(patchCall?.url).toContain("/disputes/dspt_1");
    expect(patchCall?.url).toContain("api.whop.com");
    const sent = JSON.parse(String(patchCall?.init?.body)) as { evidence: Record<string, unknown> };
    expect(sent.evidence.customer_name).toBe("Member One");
    // Staged evidence is stored and returned by the detail endpoint.
    const detail = await reqJson(h, "GET", "/api/dashboard/biz_A/disputes/dspt_1", { token: "tok_admin" });
    expect((detail.body as { evidence: { notes: string } }).evidence.notes).toBe("Access log attached");
  });

  it("stage drops unknown evidence keys and rejects non-string values", async () => {
    const h = makeHarness({ apiKey: "test_key" });
    await seedTwoCompanies(h.db, "pro");
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A" });
    h.fetchImpl = whopMock();
    const bad = await reqJson(h, "POST", "/api/dashboard/biz_A/disputes/dspt_1/stage", {
      token: "tok_admin",
      body: { evidence: { customer_name: 42 } },
    });
    expect(bad.status).toBe(400);
    const ok = await reqJson(h, "POST", "/api/dashboard/biz_A/disputes/dspt_1/stage", {
      token: "tok_admin",
      body: { evidence: { customer_name: "Member One", injected_field: "drop me", documents: ["doc_1"] } },
    });
    expect(ok.status).toBe(200);
    const patchCall = h.fetchCalls.find((c) => (c.init?.method ?? "GET") === "PATCH");
    const sent = JSON.parse(String(patchCall?.init?.body)) as { evidence: Record<string, unknown> };
    expect(sent.evidence.injected_field).toBeUndefined();
    expect(sent.evidence.documents).toEqual(["doc_1"]);
  });

  it("stage on a locked dispute → 400 evidence_locked", async () => {
    const h = makeHarness({ apiKey: "test_key" });
    await seedTwoCompanies(h.db, "pro");
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A", evidence_editable: 0, status: "under_review" });
    h.fetchImpl = whopMock();
    const r = await reqJson(h, "POST", "/api/dashboard/biz_A/disputes/dspt_1/stage", {
      token: "tok_admin",
      body: { evidence: { notes: "too late" } },
    });
    expect(r.status).toBe(400);
    expect((r.body as { error: string }).error).toBe("evidence_locked");
    expect(h.fetchCalls.filter((c) => (c.init?.method ?? "GET") === "PATCH")).toHaveLength(0);
  });

  it("submit POSTs to Whop and updates the stored status", async () => {
    const h = makeHarness({ apiKey: "test_key" });
    await seedTwoCompanies(h.db, "pro");
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A" });
    h.fetchImpl = whopMock();
    const r = await reqJson(h, "POST", "/api/dashboard/biz_A/disputes/dspt_1/submit", { token: "tok_admin" });
    expect(r.status).toBe(200);
    expect((r.body as { dispute: { status: string } }).dispute.status).toBe("under_review");
    const row = (await h.db.prepare("SELECT * FROM disputes WHERE id = ?").bind("dspt_1").first()) as {
      status: string;
      evidence_submitted_at: string | null;
    };
    expect(row.status).toBe("under_review");
    expect(row.evidence_submitted_at).toBe("2026-12-06T12:00:00.000Z");
  });

  it("accept concedes; a non-acceptable dispute → 400 without calling Whop", async () => {
    const h = makeHarness({ apiKey: "test_key" });
    await seedTwoCompanies(h.db, "pro");
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A", acceptable: 1 });
    await seedDispute(h.db, { id: "dspt_2", company_id: "biz_A", acceptable: 0 });
    h.fetchImpl = whopMock();
    const ok = await reqJson(h, "POST", "/api/dashboard/biz_A/disputes/dspt_1/accept", { token: "tok_admin" });
    expect(ok.status).toBe(200);
    expect((ok.body as { dispute: { status: string } }).dispute.status).toBe("lost");
    const callsBefore = h.fetchCalls.length;
    const bad = await reqJson(h, "POST", "/api/dashboard/biz_A/disputes/dspt_2/accept", { token: "tok_admin" });
    expect(bad.status).toBe(400);
    expect((bad.body as { error: string }).error).toBe("not_acceptable");
    expect(h.fetchCalls.length).toBe(callsBefore);
  });

  it("stage without an API key → 503 whop_not_configured (never a crash)", async () => {
    const h = makeHarness(); // no apiKey
    await seedTwoCompanies(h.db, "pro");
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A" });
    const r = await reqJson(h, "POST", "/api/dashboard/biz_A/disputes/dspt_1/stage", {
      token: "tok_admin",
      body: { evidence: { notes: "x" } },
    });
    expect(r.status).toBe(503);
    expect((r.body as { error: string }).error).toBe("whop_not_configured");
  });

  it("detail returns {dispute, evidence, waiver} — waiver null when the buyer never signed", async () => {
    const h = makeHarness();
    await seedTwoCompanies(h.db);
    await seedDispute(h.db, { id: "dspt_1", company_id: "biz_A", buyer_user_id: "user_9", buyer_email: "ghost@example.com" });
    const r = await reqJson(h, "GET", "/api/dashboard/biz_A/disputes/dspt_1", { token: "tok_admin" });
    expect(r.status).toBe(200);
    const body = r.body as { dispute: { id: string }; evidence: unknown; waiver: unknown };
    expect(body.dispute.id).toBe("dspt_1");
    expect(body.evidence).toBeNull();
    expect(body.waiver).toBeNull();
  });
});

describe("upload evidence validation", () => {
  const file = (overrides: Partial<UploadEvidenceFile> = {}): UploadEvidenceFile => ({
    name: "evidence.pdf",
    type: "application/pdf",
    size: 1024,
    bytes: new Uint8Array(1024),
    ...overrides,
  });

  it("accepts up to 10 valid documents", () => {
    const files = Array.from({ length: 10 }, (_, i) => file({ name: `doc${i}.pdf` }));
    expect(() => validateUploadEvidenceFiles(files)).not.toThrow();
  });

  it("rejects 11 documents, an oversize document, an oversize total, and a bad MIME", () => {
    expect(() => validateUploadEvidenceFiles(Array.from({ length: 11 }, () => file()))).toThrow(/At most 10/);
    expect(() => validateUploadEvidenceFiles([file({ size: 11 * 1024 * 1024 })])).toThrow(/10 MB/);
    expect(() =>
      validateUploadEvidenceFiles([file({ size: 9 * 1024 * 1024 }), file({ size: 9 * 1024 * 1024 }), file({ size: 9 * 1024 * 1024 })]),
    ).toThrow(/25 MB/);
    expect(() => validateUploadEvidenceFiles([file({ type: "application/zip" })])).toThrow(/Unsupported evidence type/);
    expect(() => validateUploadEvidenceFiles([])).toThrow(/At least one/);
  });
});
