import { callerFrom, json } from "@/lib/firebase/server-auth";
import { getOrder } from "@/lib/orders.server";

/** One order, for the browser that placed it (?key=trackKey), its signed-in owner or the admin. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const key = new URL(request.url).searchParams.get("key") ?? "";
  const [order, caller] = await Promise.all([getOrder(id), callerFrom(request)]);
  const allowed = order && ((key && key === order.trackKey) || (caller && (caller.admin || caller.uid === order.uid)));
  if (!order || !allowed) return json({ error: "Order not found." }, 404);
  return json({ order });
}
