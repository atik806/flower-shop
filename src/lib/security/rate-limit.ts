import "server-only";
import { createHash } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";

/**
 * The visitor's IP address. On Vercel `x-vercel-forwarded-for` / `x-real-ip` are set by the
 * platform and can't be spoofed by the client; `x-forwarded-for` is the fallback elsewhere.
 */
export function clientIp(request: Request) {
  const h = request.headers;
  const ip = h.get("x-vercel-forwarded-for") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for") ?? "";
  return ip.split(",")[0].trim().slice(0, 64) || "unknown";
}

/** `local`: counted in this server instance's memory only (see rateLimit). */
export type Limit = { limit: number; windowSeconds: number; local?: boolean };

// Quick first check inside one server instance, so floods are turned away without a database write.
const local = new Map<string, { count: number; resetAt: number }>();
function localHit(key: string, { limit, windowSeconds }: Limit, now: number) {
  if (local.size > 5000) for (const [k, v] of local) if (v.resetAt <= now) local.delete(k);
  const entry = local.get(key);
  if (!entry || entry.resetAt <= now) {
    local.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { ok: true, retryAfter: 0 };
  }
  entry.count++;
  return { ok: entry.count <= limit, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
}

/**
 * Fixed-window rate limit shared by every server instance (counted in Firestore under
 * rateLimits/, emptied daily by /api/cron/cleanup, or by a TTL policy on `expiresAt` if one is
 * set). `who` is hashed, so no IPs are stored. Busy, low-risk routes use `local` limits, which cost
 * no database writes: otherwise one visitor could use up the database's daily quota.
 */
export async function rateLimit(bucket: string, who: string, rule: Limit): Promise<{ ok: boolean; retryAfter: number }> {
  const now = Date.now();
  const id = createHash("sha256").update(`${bucket}|${who}`).digest("hex").slice(0, 40);
  const quick = localHit(id, rule, now);
  if (!quick.ok || rule.local) return quick;

  const window = Math.floor(now / (rule.windowSeconds * 1000));
  const resetAt = (window + 1) * rule.windowSeconds * 1000;
  const ref = adminDb().doc(`rateLimits/${bucket}_${id}_${window}`);
  try {
    const count = await adminDb().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const next = ((snap.data()?.count as number | undefined) ?? 0) + 1;
      if (next <= rule.limit + 1) {
        tx.set(ref, { count: FieldValue.increment(1), expiresAt: Timestamp.fromMillis(resetAt + 60_000) }, { merge: true });
      }
      return next;
    });
    return { ok: count <= rule.limit, retryAfter: Math.ceil((resetAt - now) / 1000) };
  } catch (error) {
    // The database is unreachable: the per-instance check above still applies.
    console.error("[rate-limit]", error);
    return { ok: true, retryAfter: 0 };
  }
}
