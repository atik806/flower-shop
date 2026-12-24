import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { ADMIN_SESSION_SECONDS, roleAtLeast, type TeamRole } from "@/lib/team";
import { findMember } from "@/lib/team.server";

export type Caller = {
  uid: string;
  email?: string;
  /** The shop owner (`admin` custom claim). People the owner adds have a role in admins/{uid} instead. */
  admin: boolean;
  name?: string;
  /** Has a Google account linked. Anyone can make an email/password account, so coupons need this. */
  google: boolean;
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
    const firebase = (payload.firebase ?? {}) as { sign_in_second_factor?: unknown; identities?: Record<string, unknown> };
    return {
      uid,
      email: typeof payload.email === "string" ? payload.email : undefined,
      admin: payload.admin === true,
      name: typeof payload.name === "string" ? payload.name : undefined,
      google: Boolean(firebase.identities?.["google.com"]),
      mfa: typeof firebase.sign_in_second_factor === "string",
      authTime,
    };
  } catch {
    return null;
  }
}

const adminMfaRequired = () => process.env.ADMIN_REQUIRE_MFA === "true";

type TeamCheck = { caller: Caller; role: TeamRole; error?: never } | { caller?: never; role?: never; error: Response };

/**
 * The team member behind a request, or an error response. Checks their role (read fresh from
 * admins/{uid}, so removing someone works at once), the session age and (with
 * ADMIN_REQUIRE_MFA=true) that they signed in with their authenticator app.
 */
async function requireRole(request: Request, needed: TeamRole): Promise<TeamCheck> {
  const caller = await callerFrom(request);
  if (!caller) return { error: json({ error: "Sign in to the shop admin to do this." }, 403) };
  const role: TeamRole | undefined = caller.admin ? "owner" : (await findMember(caller.uid))?.role;
  if (!role) return { error: json({ error: "Sign in to the shop admin to do this." }, 403) };
  if (!roleAtLeast(role, needed)) return { error: json({ error: "Your account isn't allowed to do this. Ask the shop owner." }, 403) };
  if (Date.now() / 1000 - caller.authTime > ADMIN_SESSION_SECONDS) {
    return { error: json({ error: "Your admin session has expired. Sign out and sign in again.", code: "reauth" }, 401) };
  }
  if (adminMfaRequired() && !caller.mfa) {
    return { error: json({ error: "Sign in with your authenticator app code to make admin changes.", code: "mfa" }, 403) };
  }
  return { caller, role };
}

/** Anyone on the team: orders and customer messages. */
export const requireStaff = (request: Request) => requireRole(request, "staff");
/** Admins and the owner: everything in the shop. */
export const requireAdmin = (request: Request) => requireRole(request, "admin");
/** Only the owner: who is on the team. */
export const requireOwner = (request: Request) => requireRole(request, "owner");

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
