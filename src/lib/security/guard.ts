import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { json } from "@/lib/firebase/server-auth";
import { clientIp, rateLimit, type Limit } from "./rate-limit";

/**
 * Browsers always send Origin on cross-site POST/PUT/PATCH/DELETE. Refuse those from other
 * sites, so another page can't make a visitor's browser place orders or use coupons.
 */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

// ---------- Firebase App Check ----------
// Proves a request came from our own web app (reCAPTCHA Enterprise attestation), not a script.
// Turned on by FIREBASE_APP_CHECK_ENFORCE=true once the site key is set and tokens are flowing.

const projectNumber = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "";
const appCheckKeys = createRemoteJWKSet(new URL("https://firebaseappcheck.googleapis.com/v1/jwks"));

export async function appCheckOk(request: Request) {
  if (process.env.FIREBASE_APP_CHECK_ENFORCE !== "true") return true;
  const token = request.headers.get("x-firebase-appcheck") ?? "";
  if (!token || !projectNumber) return false;
  try {
    await jwtVerify(token, appCheckKeys, {
      algorithms: ["RS256"],
      issuer: `https://firebaseappcheck.googleapis.com/${projectNumber}`,
      audience: `projects/${projectNumber}`,
    });
    return true;
  } catch {
    return false;
  }
}

// ---------- Cloudflare Turnstile ----------
// Bot check on the checkout. Off until TURNSTILE_SECRET_KEY is set.

export const turnstileEnabled = () => Boolean(process.env.TURNSTILE_SECRET_KEY);

export async function turnstileOk(token: unknown, request: Request) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const body = new URLSearchParams({ secret, response: token, remoteip: clientIp(request) });
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, signal: AbortSignal.timeout(8000) });
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch (error) {
    console.error("[turnstile]", error);
    return false;
  }
}

/**
 * The checks every public API route runs first: same-site origin, App Check and rate limits
 * (by IP, plus any extra keys such as a phone number). Returns an error response, or null to go on.
 */
export async function guard(
  request: Request,
  bucket: string,
  rules: Limit[],
  extra: { key: string; rules: Limit[] }[] = [],
): Promise<Response | null> {
  if (request.method !== "GET" && !sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  if (!(await appCheckOk(request))) return json({ error: "Please refresh the page and try again." }, 401);
  const ip = clientIp(request);
  const checks = [
    ...rules.map((rule, i) => ({ bucket: `${bucket}-ip${i}`, who: ip, rule })),
    ...extra.flatMap(({ key, rules: keyRules }) => keyRules.map((rule, i) => ({ bucket: `${bucket}-k${i}`, who: key, rule }))),
  ].sort((a, b) => b.rule.windowSeconds - a.rule.windowSeconds);
  // Longest window first, stopping at the first limit reached: someone over their daily limit
  // causes no more database writes for the short ones.
  for (const check of checks) {
    const result = await rateLimit(check.bucket, check.who, check.rule);
    if (!result.ok) {
      return json({ error: "Too many tries. Please wait a little and try again." }, 429, { "Retry-After": String(Math.max(result.retryAfter, 1)) });
    }
  }
  return null;
}
