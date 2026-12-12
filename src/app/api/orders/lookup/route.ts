import { normalizeBdPhone } from "@/lib/delivery";
import { json } from "@/lib/firebase/server-auth";
import { publicOrderView } from "@/lib/order-model";
import { getOrder } from "@/lib/orders.server";
import { guard } from "@/lib/security/guard";
import { orderLookupSchema } from "@/lib/validation";

// Only the 8-character order numbers (about a trillion possibilities) can be looked up here, so
// they can't be guessed. There's no per-phone limit: anyone could use one to block tracking for
// someone else's number.
const PUBLIC_ORDER_ID = /^PG-[A-HJ-NP-Z2-9]{8}$/;

/**
 * Track an order with its number and the sender's or recipient's mobile. Rate limited by IP and
 * answers with the delivery status only: no addresses, contact details or card messages.
 */
export async function POST(request: Request) {
  const blocked = await guard(request, "lookup", [
    { limit: 10, windowSeconds: 10 * 60 },
    { limit: 40, windowSeconds: 24 * 60 * 60 },
  ]);
  if (blocked) return blocked;

  const parsed = orderLookupSchema.safeParse(await request.json().catch(() => null));
  const raw = parsed.success ? parsed.data.phone.replace(/[\s-]/g, "") : "";
  const phone = normalizeBdPhone(raw) ?? raw;
  const id = parsed.success ? parsed.data.id.trim().toUpperCase() : "";
  const order = PUBLIC_ORDER_ID.test(id) && phone.length >= 8 ? await getOrder(id) : null;
  if (!order || (order.sender.phone !== phone && order.recipient.phone !== phone)) {
    return json({ error: "We couldn't find an order with that number and phone." }, 404);
  }
  return json({ order: publicOrderView(order) });
}
