// checkAccess retry (transient Whop blip, E2E 2026-12-07) + client 503
// message mapping: a transient access-check failure must read as a retry,
// never as "not configured".
import { describe, expect, it, vi, afterEach } from "vitest";
import { checkAccess, AccessCheckUnavailable } from "../src/server/whop";
import { api, ApiError, SUPPORT_EMAIL } from "../src/client/lib/api";
import type { Env } from "../src/server/env";

const ENV = {
  WHOP_API_KEY: "whop_test_key",
  WHOP_APP_ID: "app_test",
  WHOP_API_BASE: "https://api.whop.com/api/v1",
  WHOP_API_VERSION_DATE: "2026-12-04-3",
  WHOP_JWKS_URL: "https://api.whop.com/.well-known/jwks.json",
} as Env;

function okResponse(): Response {
  return new Response(JSON.stringify({ has_access: true, access_level: "admin" }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

function errResponse(status: number): Response {
  return new Response(JSON.stringify({ error: "x" }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("checkAccess retry", () => {
  it("retries once after a network error, then succeeds", async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce(okResponse());
    const res = await checkAccess(ENV, "user_1", "exp_1", fetcher as never);
    expect(res).toEqual({ has_access: true, access_level: "admin" });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("retries once after a Whop 500, then succeeds", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(errResponse(500)).mockResolvedValueOnce(okResponse());
    const res = await checkAccess(ENV, "user_1", "exp_1", fetcher as never);
    expect(res.has_access).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("does NOT retry a 401 — throws immediately, called once", async () => {
    const fetcher = vi.fn().mockResolvedValue(errResponse(401));
    await expect(checkAccess(ENV, "user_1", "exp_1", fetcher as never)).rejects.toBeInstanceOf(
      AccessCheckUnavailable,
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("throws after two consecutive network failures", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("down"));
    await expect(checkAccess(ENV, "user_1", "exp_1", fetcher as never)).rejects.toBeInstanceOf(
      AccessCheckUnavailable,
    );
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("throws without calling the fetcher when no API key is set", async () => {
    const fetcher = vi.fn();
    await expect(
      checkAccess({ ...ENV, WHOP_API_KEY: "" }, "user_1", "exp_1", fetcher as never),
    ).rejects.toBeInstanceOf(AccessCheckUnavailable);
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe("client 503 message mapping", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubFetch(status: number, error: string): void {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error }), {
          status,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
  }

  it("access_check_unavailable reads as a retry, not 'not configured'", async () => {
    stubFetch(503, "access_check_unavailable");
    const err = await api.getExperience("exp_1").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).message).toBe("Whop could not verify access just now. Try again in a moment.");
    expect((err as ApiError).message).not.toContain("not configured");
  });

  it("app_not_configured still reads as 'not configured'", async () => {
    stubFetch(503, "app_not_configured");
    const err = await api.getExperience("exp_1").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).message).toBe(`ChargeShield is not configured yet. Contact support at ${SUPPORT_EMAIL}.`);
  });

  it("billing_not_configured still reads as the checkout message", async () => {
    stubFetch(503, "billing_not_configured");
    const err = await api.getExperience("exp_1").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).message).toBe(`Checkout is not configured for this app yet. Contact support at ${SUPPORT_EMAIL}.`);
  });
});
