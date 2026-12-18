import { timingSafeEqual } from "node:crypto";
import { connection, NextResponse } from "next/server";
import { deleteExpiredRateLimits } from "@/lib/security/cleanup.server";

/** Same-length constant-time compare, so the secret can't be guessed byte by byte. */
function sameSecret(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Daily housekeeping, called by Vercel Cron (vercel.json). Vercel sends
 * `Authorization: Bearer <CRON_SECRET>`; anything else is refused, and with no secret set the
 * route doesn't exist.
 */
export async function GET(request: Request) {
  await connection(); // run on every request, never prerendered at build time
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < 16) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const auth = request.headers.get("authorization") ?? "";
  if (!sameSecret(auth, `Bearer ${secret}`)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  try {
    const rateLimits = await deleteExpiredRateLimits();
    return NextResponse.json({ ok: true, deleted: { rateLimits } });
  } catch (error) {
    console.error("[cron/cleanup]", error);
    return NextResponse.json({ error: "Cleanup failed." }, { status: 500 });
  }
}
