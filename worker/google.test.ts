import { describe, expect, it } from "vitest";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { verifyGoogleIdToken } from "./google";

const CLIENT = "test-client.apps.googleusercontent.com";

async function setup() {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256" };
  const keys = createLocalJWKSet({ keys: [jwk] });
  const sign = (claims: Record<string, unknown>, opts: { exp?: string; iss?: string; aud?: string } = {}) =>
    new SignJWT({ email: "someone@example.com", name: "Someone", ...claims })
      .setProtectedHeader({ alg: "RS256", kid: "k1" })
      .setIssuer(opts.iss ?? "https://accounts.google.com")
      .setAudience(opts.aud ?? CLIENT)
      .setSubject("1234567890")
      .setIssuedAt()
      .setExpirationTime(opts.exp ?? "1h")
      .sign(privateKey);
  return { keys, sign, privateKey };
}

describe("verifyGoogleIdToken", () => {
  it("returns only the subject for a valid token", async () => {
    const { keys, sign } = await setup();
    expect(await verifyGoogleIdToken(await sign({}), CLIENT, keys)).toEqual({ sub: "1234567890" });
  });
  it("accepts the bare issuer form Google also uses", async () => {
    const { keys, sign } = await setup();
    await expect(verifyGoogleIdToken(await sign({}, { iss: "accounts.google.com" }), CLIENT, keys)).resolves.toBeTruthy();
  });
  it("rejects another app's token", async () => {
    const { keys, sign } = await setup();
    await expect(verifyGoogleIdToken(await sign({}, { aud: "other-app" }), CLIENT, keys)).rejects.toThrow();
  });
  it("rejects a foreign issuer", async () => {
    const { keys, sign } = await setup();
    await expect(verifyGoogleIdToken(await sign({}, { iss: "https://evil.example" }), CLIENT, keys)).rejects.toThrow();
  });
  it("rejects an expired token", async () => {
    const { keys, sign } = await setup();
    await expect(verifyGoogleIdToken(await sign({}, { exp: "-5m" }), CLIENT, keys)).rejects.toThrow();
  });
  it("rejects a token signed by a different key", async () => {
    const { keys } = await setup();
    const other = await setup();
    await expect(verifyGoogleIdToken(await other.sign({}), CLIENT, keys)).rejects.toThrow();
  });
  it("rejects garbage", async () => {
    const { keys } = await setup();
    await expect(verifyGoogleIdToken("not.a.jwt", CLIENT, keys)).rejects.toThrow();
  });
});
