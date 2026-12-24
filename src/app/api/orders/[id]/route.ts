import { json } from "@/lib/firebase/server-auth";
import { orderForRequest } from "@/lib/orders.server";
import { guard } from "@/lib/security/guard";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const blocked = await guard(request, "order-read", [
    { limit: 30, windowSeconds: 60, local: true },
    { limit: 2000, windowSeconds: 24 * 60 * 60, local: true },
  ]);
  if (blocked) return blocked;
  const order = await orderForRequest(request, (await params).id);
  if (!order) return json({ error: "Order not found." }, 404);
  return json({ order });
}
