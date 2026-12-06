// Hand-rolled jose ES256 verification against a local JWKS.
import { describe, expect, it } from "vitest";
import { generateKeyPair, exportJWK, createLocalJWKSet, SignJWT } from "jose";
import { verifyWithKeySet, WHOP_JWT_ISSUER, AuthError } from "../src/server/auth";

const APP_ID = "app_test";

async function makeToken(opts: {
  appId?: string;
  issuer?: string;
  sub?: string;
  expiresInSeconds?: number;
}): Promise<{ token: string; keySet: ReturnType<typeof createLocalJWKSet> }> {
  const { publicKey, privateKey } = await generateKeyPair("ES256");
  const jwk = await exportJWK(publicKey);
  const keySet = createLocalJWKSet({ keys: [{ ...jwk, kid: "test-key", alg: "ES256", use: "sig" }] });
  const now = Math.floor(Date.now() / 1000);
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: "test-key" })
    .setIssuer(opts.issuer ?? WHOP_JWT_ISSUER)
    .setAudience(opts.appId ?? APP_ID)
    .setSubject(opts.sub ?? "user_1")
    .setIssuedAt(now)
    .setExpirationTime(now + (opts.expiresInSeconds ?? 300))
    .sign(privateKey);
  return { token, keySet };
}

describe("verifyWithKeySet", () => {
  it("accepts a valid token for this app id", async () => {
    const { token, keySet } = await makeToken({});
    const { userId } = await verifyWithKeySet(token, keySet, APP_ID);
    expect(userId).toBe("user_1");
  });

  it("rejects a token issued for another app id", async () => {
    const { token, keySet } = await makeToken({ appId: "app_other" });
    await expect(verifyWithKeySet(token, keySet, APP_ID)).rejects.toBeInstanceOf(AuthError);
  });

  it("rejects a token with the wrong issuer", async () => {
    const { token, keySet } = await makeToken({ issuer: "urn:whopcom:other" });
    await expect(verifyWithKeySet(token, keySet, APP_ID)).rejects.toBeInstanceOf(AuthError);
  });

  it("rejects an expired token with token_expired", async () => {
    const { token, keySet } = await makeToken({ expiresInSeconds: -10 });
    await expect(verifyWithKeySet(token, keySet, APP_ID)).rejects.toMatchObject({ code: "token_expired" });
  });

  it("rejects a token with no subject", async () => {
    const { publicKey, privateKey } = await generateKeyPair("ES256");
    const jwk = await exportJWK(publicKey);
    const keySet = createLocalJWKSet({ keys: [{ ...jwk, kid: "k1", alg: "ES256", use: "sig" }] });
    const now = Math.floor(Date.now() / 1000);
    const token = await new SignJWT({})
      .setProtectedHeader({ alg: "ES256", kid: "k1" })
      .setIssuer(WHOP_JWT_ISSUER)
      .setAudience(APP_ID)
      .setIssuedAt(now)
      .setExpirationTime(now + 300)
      .sign(privateKey);
    await expect(verifyWithKeySet(token, keySet, APP_ID)).rejects.toBeInstanceOf(AuthError);
  });

  it("rejects garbage and an empty app id", async () => {
    const { keySet } = await makeToken({});
    await expect(verifyWithKeySet("not-a-jwt", keySet, APP_ID)).rejects.toBeInstanceOf(AuthError);
    const { token } = await makeToken({});
    await expect(verifyWithKeySet(token, keySet, "")).rejects.toMatchObject({ code: "app_not_configured" });
  });
});
