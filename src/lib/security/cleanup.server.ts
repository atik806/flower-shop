import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";

/**
 * Deletes rate-limit counters whose window has ended. Firestore's TTL policy would do this on
 * its own, but it can only be switched on from the Google Cloud console; this keeps the
 * collection small either way. Stops after `max` documents so one run stays well inside the
 * function's time limit — the next day's run picks up the rest.
 */
export async function deleteExpiredRateLimits(now = Date.now(), max = 5000): Promise<number> {
  const db = adminDb();
  const cutoff = Timestamp.fromMillis(now);
  let deleted = 0;
  while (deleted < max) {
    const snap = await db
      .collection("rateLimits")
      .where("expiresAt", "<=", cutoff)
      .limit(Math.min(400, max - deleted))
      .get();
    if (snap.empty) break;
    const batch = db.batch();
    for (const doc of snap.docs) batch.delete(doc.ref);
    await batch.commit();
    deleted += snap.size;
    if (snap.size < 400) break;
  }
  return deleted;
}
