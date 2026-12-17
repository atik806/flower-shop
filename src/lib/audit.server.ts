import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import type { Caller } from "@/lib/firebase/server-auth";
import { clientIp } from "@/lib/security/rate-limit";

/**
 * Record an admin change in auditLog/ (who, what, when, from where). Only the server writes it;
 * the admin can read it on the Activity page. Never throws: a failed log must not undo the change.
 */
export async function logAdmin(request: Request, caller: Pick<Caller, "uid" | "email"> | null, action: string, target: string, summary: string) {
  try {
    await adminDb()
      .collection("auditLog")
      .add({
        at: FieldValue.serverTimestamp(),
        atIso: new Date().toISOString(),
        uid: caller?.uid ?? null,
        email: caller?.email ?? null,
        action,
        target: target.slice(0, 120),
        summary: summary.slice(0, 500),
        ip: clientIp(request),
        userAgent: (request.headers.get("user-agent") ?? "").slice(0, 200),
      });
  } catch (error) {
    console.error("[audit]", error);
  }
}
