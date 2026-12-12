import { callerFrom, json } from "@/lib/firebase/server-auth";
import type { CartLine } from "@/lib/order-model";
import { previewCoupon } from "@/lib/orders.server";
import { readShopData } from "@/lib/shop-data.server";

/** Checkout "Apply": what a code would take off this basket. Nothing is used up until the order is placed. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { code?: string; lines?: CartLine[] } | null;
  if (!body?.code || !Array.isArray(body.lines)) return json({ ok: false, error: "Enter a code." }, 400);
  const [caller, data] = await Promise.all([callerFrom(request), readShopData()]);
  try {
    const result = await previewCoupon(body.code, body.lines.slice(0, 30), data, caller);
    return result.ok ? json({ ok: true, code: result.coupon.code, discount: result.discount, description: result.coupon.description }) : json(result);
  } catch (error) {
    console.error("[coupons] validate", error);
    return json({ ok: false, error: "Couldn't check that code. Please try again." }, 500);
  }
}
