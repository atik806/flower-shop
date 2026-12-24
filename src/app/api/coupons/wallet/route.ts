import { couponStatus, normalizeCoupon, type Coupon } from "@/lib/coupons";
import { adminDb } from "@/lib/firebase/admin";
import { callerFrom, json } from "@/lib/firebase/server-auth";
import { guard } from "@/lib/security/guard";

/** Signed-in customers: their welcome code plus member coupons the admin shows in wallets. */
export async function GET(request: Request) {
  const blocked = await guard(request, "wallet", [
    { limit: 30, windowSeconds: 60, local: true },
    { limit: 1000, windowSeconds: 24 * 60 * 60, local: true },
  ]);
  if (blocked) return blocked;
  const caller = await callerFrom(request);
  if (!caller?.google) return json({ error: "Sign in with Google to see your coupons." }, 401);
  const db = adminDb();
  const [walletSnap, userSnap, usesSnap] = await Promise.all([
    db.collection("coupons").where("inWallet", "==", true).limit(30).get(),
    db.doc(`users/${caller.uid}`).get(),
    db.collection(`users/${caller.uid}/couponUses`).get(),
  ]);
  const uses = new Map(usesSnap.docs.map((d) => [d.id, (d.data().count as number) ?? 0]));
  const welcomeCode = userSnap.data()?.welcomeCode as string | undefined;
  const coupons = walletSnap.docs.map((d) => normalizeCoupon({ ...(d.data() as Coupon), code: d.id }));
  if (welcomeCode && !coupons.some((c) => c.code === welcomeCode)) {
    const welcome = await db.doc(`coupons/${welcomeCode}`).get();
    if (welcome.exists) coupons.unshift(normalizeCoupon({ ...(welcome.data() as Coupon), code: welcome.id }));
  }
  const list = coupons
    .filter((c) => !c.welcome || c.code === welcomeCode)
    .filter((c) => {
      const status = couponStatus(c);
      return status === "live" || status === "scheduled";
    })
    .map((c) => ({
      code: c.code,
      description: c.description,
      kind: c.kind,
      value: c.value,
      maxDiscount: c.maxDiscount,
      minSubtotal: c.minSubtotal,
      startDate: c.startDate,
      endDate: c.endDate,
      welcome: c.welcome,
      status: couponStatus(c),
      usedUp: c.perUserLimit > 0 && (uses.get(c.code) ?? 0) >= c.perUserLimit,
    }));
  return json({ coupons: list });
}
