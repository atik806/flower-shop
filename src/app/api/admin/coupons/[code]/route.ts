import { z } from "zod";
import { logAdmin } from "@/lib/audit.server";
import { couponText } from "@/lib/coupons";
import { adminDb } from "@/lib/firebase/admin";
import { json, requireAdmin } from "@/lib/firebase/server-auth";
import { sameOrigin } from "@/lib/security/guard";
import { couponSchema, firstIssue } from "@/lib/validation";

const codeOk = (code: string) => /^[A-Z0-9_-]{3,24}$/.test(code);
const toggleSchema = z.object({ enabled: z.boolean() }).strict();

/** Admin: edit a coupon (the whole coupon), or just switch it on/off ({ enabled }). usedCount is never changed here. */
export async function PATCH(request: Request, { params }: { params: Promise<{ code: string }> }) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireAdmin(request);
  if (error) return error;
  const code = decodeURIComponent((await params).code).toUpperCase();
  if (!codeOk(code)) return json({ error: "Coupon not found." }, 404);
  const body = await request.json().catch(() => null);

  const toggle = toggleSchema.safeParse(body);
  const full = toggle.success ? null : couponSchema.safeParse({ ...(body ?? {}), code });
  if (full && !full.success) return json({ error: firstIssue(full.error) }, 400);

  const db = adminDb();
  const ref = db.collection("coupons").doc(code);
  const snap = await ref.get();
  if (!snap.exists) return json({ error: "Coupon not found." }, 404);
  const turningOnWelcome = full?.success ? full.data.welcome && full.data.enabled : toggle.success && toggle.data.enabled && snap.data()?.welcome === true;
  if (turningOnWelcome) {
    const others = await db.collection("coupons").where("welcome", "==", true).where("enabled", "==", true).limit(2).get();
    if (others.docs.some((d) => d.id !== code)) return json({ error: "Another coupon is already the welcome gift. Turn that one off first." }, 409);
  }

  if (toggle.success) {
    await ref.update({ enabled: toggle.data.enabled });
    await logAdmin(request, caller, "coupon.toggle", code, toggle.data.enabled ? "Turned on" : "Turned off");
  } else if (full?.success) {
    const { code: _code, createdAt: _createdAt, ...rest } = full.data;
    void _code;
    void _createdAt;
    await ref.update(rest);
    await logAdmin(request, caller, "coupon.update", code, couponText(full.data));
  }
  return json({ ok: true });
}

/** Admin: delete a coupon. */
export async function DELETE(request: Request, { params }: { params: Promise<{ code: string }> }) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireAdmin(request);
  if (error) return error;
  const code = decodeURIComponent((await params).code).toUpperCase();
  if (!codeOk(code)) return json({ error: "Coupon not found." }, 404);
  await adminDb().collection("coupons").doc(code).delete();
  await logAdmin(request, caller, "coupon.delete", code, "Deleted");
  return json({ ok: true });
}
