import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

// Google's signing keys; jose caches them per isolate and refetches on rotation.
const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

/**
 * Verify a Google Identity Services ID token and return only the stable,
 * anonymous account id (`sub`). Email, name and picture are deliberately ignored.
 */
export async function verifyGoogleIdToken(
  token: string,
  clientId: string,
  keys: JWTVerifyGetKey = GOOGLE_JWKS,
): Promise<{ sub: string }> {
  const { payload } = await jwtVerify(token, keys, {
    issuer: GOOGLE_ISSUERS,
    audience: clientId,
    algorithms: ["RS256"],
    clockTolerance: 30,
  });
  if (typeof payload.sub !== "string" || !payload.sub) throw new Error("token has no subject");
  return { sub: payload.sub };
}
