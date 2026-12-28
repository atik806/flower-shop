import { after } from "next/server";
import { notifyNewOrder } from "@/lib/telegram/notify.server";
import { callerFrom, json } from "@/lib/firebase/server-auth";
import { createOrder, OrderError, type OrderInput } from "@/lib/orders.server";
import { onlinePaymentsEnabled, startPayment } from "@/lib/payments.server";
import { guard, turnstileOk } from "@/lib/security/guard";
import { readShopData } from "@/lib/shop-data.server";
import { orderInputSchema } from "@/lib/validation";

/** Place an order (guests and signed-in customers). Prices are worked out here, not trusted from the browser. */
export async function POST(request: Request) {
  const blocked = await guard(request, "order", [
    { limit: 5, windowSeconds: 10 * 60 },
    { limit: 20, windowSeconds: 24 * 60 * 60 },
  ]);
  if (blocked) return blocked;

  const parsed = orderInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Some order details are missing or invalid. Please check the form." }, 400);
  if (!(await turnstileOk(parsed.data.turnstileToken, request))) {
    return json({ error: "Please complete the \"I'm not a robot\" check and try again.", code: "turnstile" }, 400);
  }

  const caller = await callerFrom(request);
  try {
    const shop = await readShopData();
    // Read fresh, so a page left open since before the shop closed can't place an order.
    if (shop.closure.on) {
      const { phone, whatsapp } = shop.content.contact;
      const reach = phone || whatsapp;
      return json({ error: `The shop is closed right now, so this order wasn't placed. If you already sent the payment, contact us${reach ? ` on ${reach}` : ""} and we'll sort it out.` }, 503);
    }
    const { order, repeated } = await createOrder(parsed.data as OrderInput, shop, caller);
    // Tell the shop on Telegram, after the customer has their answer (off unless set up).
    if (!repeated) after(() => notifyNewOrder(order));
    let paymentUrl: string | null = null;
    if (order.payment !== "cod" && order.paymentStatus !== "paid" && onlinePaymentsEnabled()) {
      try {
        paymentUrl = await startPayment(order);
      } catch (error) {
        // The order is saved; the customer can retry the payment from the order page.
        console.error("[orders] start payment", error);
      }
    }
    return json({ order, paymentUrl });
  } catch (error) {
    if (error instanceof OrderError) return json({ error: error.message }, error.status);
    console.error("[orders] create", error);
    return json({ error: "We couldn't place your order. Please try again." }, 500);
  }
}
