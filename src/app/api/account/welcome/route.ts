import { adminDb } from "@/lib/firebase/admin";
import { callerFrom, json } from "@/lib/firebase/server-auth";
import { guard } from "@/lib/security/guard";
import { couponStatus, normalizeCoupon, type Coupon } from "@/lib/coupons";

/** First sign-in: give the account the current welcome coupon (once). */
export async function POST(request: Request) {
  const blocked = await guard(request, "welcome", [
    { limit: 10, windowSeconds: 60, local: true },
    { limit: 200, windowSeconds: 24 * 60 * 60, local: true },
  ]);
  if (blocked) return blocked;
  const caller = await callerFrom(request);
  // Google accounts only: email/password ones can be made in bulk by a script.
  if (!caller?.google) return json({ error: "Sign in with Google first." }, 401);
  const db = adminDb();
  const userRef = db.doc(`users/${caller.uid}`);
  const welcome = await db.collection("coupons").where("welcome", "==", true).limit(5).get();
  const live = welcome.docs.map((d) => normalizeCoupon({ ...(d.data() as Coupon), code: d.id })).find((c) => couponStatus(c) === "live");

  const code = await db.runTransaction(async (tx) => {
    const user = await tx.get(userRef);
    if (user.data()?.welcomeChecked) return (user.data()?.welcomeCode as string | undefined) ?? null;
    tx.set(userRef, { welcomeChecked: true, ...(live ? { welcomeCode: live.code } : {}) }, { merge: true });
    return live?.code ?? null;
  });
  return json({ welcomeCode: code });
}
