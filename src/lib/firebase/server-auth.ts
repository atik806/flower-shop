import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";

export type Caller = {
  uid: string;
  email?: string;
  admin: boolean;
  name?: string;
  /** Signed in with a second factor (authenticator app). */
  mfa: boolean;
  /** When the user last typed their password / picked their Google account (seconds). */
  authTime: number;
};

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "";

// Google's public keys for Firebase ID tokens. Verified here with `jose` rather than
// firebase-admin's verifyIdToken, whose jwks-rsa dependency can't load on Vercel's runtime.
const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

/** The signed-in Firebase user behind a request (Authorization: Bearer <ID token>), or null for guests. */
export async function callerFrom(request: Request): Promise<Caller | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token || token.length > 4096 || !projectId) return null;
  try {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ["RS256"],
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    const uid = typeof payload.sub === "string" ? payload.sub : "";
    const authTime = typeof payload.auth_time === "number" ? payload.auth_time : Infinity;
    if (!uid || uid.length > 128 || authTime > Date.now() / 1000 + 5) return null;
    const firebase = (payload.firebase ?? {}) as { sign_in_second_factor?: unknown };
    return {
      uid,
      email: typeof payload.email === "string" ? payload.email : undefined,
      admin: payload.admin === true,
      name: typeof payload.name === "string" ? payload.name : undefined,
      mfa: typeof firebase.sign_in_second_factor === "string",
      authTime,
    };
  } catch {
    return null;
  }
}

// An admin session lasts at most this long after the password was typed, then they sign in again.
const ADMIN_SESSION_SECONDS = 7 * 24 * 60 * 60;
const adminMfaRequired = () => process.env.ADMIN_REQUIRE_MFA === "true";

/**
 * The admin behind a request, or an error response. Checks the admin claim, the session age
 * and (with ADMIN_REQUIRE_MFA=true) that they signed in with their authenticator app.
 */
export async function requireAdmin(request: Request): Promise<{ caller: Caller; error?: never } | { caller?: never; error: Response }> {
  const caller = await callerFrom(request);
  if (!caller?.admin) return { error: json({ error: "Sign in as the admin to do this." }, 403) };
  if (Date.now() / 1000 - caller.authTime > ADMIN_SESSION_SECONDS) {
    return { error: json({ error: "Your admin session has expired. Sign out and sign in again.", code: "reauth" }, 401) };
  }
  if (adminMfaRequired() && !caller.mfa) {
    return { error: json({ error: "Sign in with your authenticator app code to make admin changes.", code: "mfa" }, 403) };
  }
  return { caller };
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
