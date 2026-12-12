import { callerFrom, json } from "@/lib/firebase/server-auth";
import { createOrder, OrderError, type OrderInput } from "@/lib/orders.server";
import { readShopData } from "@/lib/shop-data.server";

/** Place an order (guests and signed-in customers). Prices are worked out here, not trusted from the browser. */
export async function POST(request: Request) {
  const caller = await callerFrom(request);
  const input = (await request.json().catch(() => null)) as OrderInput | null;
  if (!input) return json({ error: "Invalid order." }, 400);
  try {
    const order = await createOrder(input, await readShopData(), caller);
    return json({ order });
  } catch (error) {
    if (error instanceof OrderError) return json({ error: error.message }, error.status);
    console.error("[orders] create", error);
    return json({ error: "We couldn't place your order. Please try again." }, 500);
  }
}
