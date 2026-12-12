import { normalizeBdPhone } from "@/lib/delivery";
import { json } from "@/lib/firebase/server-auth";
import { getOrder } from "@/lib/orders.server";

/** Track an order with its number and the sender's or recipient's mobile. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { id?: string; phone?: string } | null;
  const id = String(body?.id ?? "").trim();
  const raw = String(body?.phone ?? "").replace(/[\s-]/g, "");
  const phone = normalizeBdPhone(raw) ?? raw;
  const order = phone.length >= 8 ? await getOrder(id) : null;
  if (!order || (order.sender.phone !== phone && order.recipient.phone !== phone)) {
    return json({ error: "We couldn't find an order with that number and phone." }, 404);
  }
  return json({ order });
}
