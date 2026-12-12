import { logAdmin } from "@/lib/audit.server";
import { couponText } from "@/lib/coupons";
import { adminDb } from "@/lib/firebase/admin";
import { json, requireAdmin } from "@/lib/firebase/server-auth";
import { sameOrigin } from "@/lib/security/guard";
import { couponSchema, firstIssue } from "@/lib/validation";

/** Admin: create a coupon. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireAdmin(request);
  if (error) return error;
  const parsed = couponSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const coupon = parsed.data;
  const db = adminDb();
  const ref = db.collection("coupons").doc(coupon.code);
  const created = await db.runTransaction(async (tx) => {
    if ((await tx.get(ref)).exists) return false;
    if (coupon.welcome) {
      const others = await tx.get(db.collection("coupons").where("welcome", "==", true).where("enabled", "==", true).limit(1));
      if (!others.empty && coupon.enabled) throw new Error("welcome");
    }
    const { code, ...rest } = coupon;
    void code;
    tx.create(ref, { ...rest, createdAt: new Date().toISOString(), usedCount: 0 });
    return true;
  }).catch((e: Error) => (e.message === "welcome" ? "welcome" : Promise.reject(e)));
  if (created === "welcome") return json({ error: "Another coupon is already the welcome gift. Turn that one off first." }, 409);
  if (!created) return json({ error: "A coupon with this code already exists." }, 409);
  await logAdmin(request, caller, "coupon.create", coupon.code, `${couponText(coupon)}${coupon.welcome ? " (welcome gift)" : ""}`);
  return json({ ok: true });
}
