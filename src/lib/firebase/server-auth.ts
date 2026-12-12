import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";

export type Caller = { uid: string; email?: string; admin: boolean; name?: string };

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
  if (!token || !projectId) return null;
  try {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ["RS256"],
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    const uid = typeof payload.sub === "string" ? payload.sub : "";
    const authTime = typeof payload.auth_time === "number" ? payload.auth_time : Infinity;
    if (!uid || uid.length > 128 || authTime > Date.now() / 1000 + 5) return null;
    return {
      uid,
      email: typeof payload.email === "string" ? payload.email : undefined,
      admin: payload.admin === true,
      name: typeof payload.name === "string" ? payload.name : undefined,
    };
  } catch {
    return null;
  }
}

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
