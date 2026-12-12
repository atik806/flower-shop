import { callerFrom, json } from "@/lib/firebase/server-auth";
import type { CartLine } from "@/lib/order-model";
import { previewCoupon } from "@/lib/orders.server";
import { guard } from "@/lib/security/guard";
import { readShopData } from "@/lib/shop-data.server";
import { couponValidateSchema } from "@/lib/validation";

/** Checkout "Apply": what a code would take off this basket. Nothing is used up until the order is placed. */
export async function POST(request: Request) {
  // Tight limits: codes must not be guessable by trying many.
  const blocked = await guard(request, "coupon", [
    { limit: 10, windowSeconds: 10 * 60 },
    { limit: 30, windowSeconds: 24 * 60 * 60 },
  ]);
  if (blocked) return blocked;
  const parsed = couponValidateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, error: "Enter a code." }, 400);
  const [caller, data] = await Promise.all([callerFrom(request), readShopData()]);
  try {
    const result = await previewCoupon(parsed.data.code, parsed.data.lines as CartLine[], data, caller);
    return result.ok ? json({ ok: true, code: result.coupon.code, discount: result.discount, description: result.coupon.description }) : json(result);
  } catch (error) {
    console.error("[coupons] validate", error);
    return json({ ok: false, error: "Couldn't check that code. Please try again." }, 500);
  }
}
