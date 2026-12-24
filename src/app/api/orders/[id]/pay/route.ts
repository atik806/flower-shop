import { json } from "@/lib/firebase/server-auth";
import { onlinePaymentsEnabled, startPayment } from "@/lib/payments.server";
import { orderForRequest } from "@/lib/orders.server";
import { guard } from "@/lib/security/guard";

/** Try an unpaid online order's payment again (same order, new gateway session). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const blocked = await guard(request, "order-pay", [
    { limit: 6, windowSeconds: 10 * 60 },
    { limit: 30, windowSeconds: 24 * 60 * 60 },
  ]);
  if (blocked) return blocked;
  const order = await orderForRequest(request, (await params).id);
  if (!order) return json({ error: "Order not found." }, 404);
  if (order.payment === "cod" || order.paymentStatus === "paid" || order.paymentStatus === "refunded") {
    return json({ error: "This order doesn't need paying online." }, 409);
  }
  if (!onlinePaymentsEnabled()) return json({ error: "Online payment isn't available right now. Please call us." }, 503);
  try {
    return json({ paymentUrl: await startPayment(order) });
  } catch (error) {
    console.error("[orders] retry payment", error);
    return json({ error: "We couldn't reach the payment gateway. Please try again in a minute." }, 502);
  }
}
