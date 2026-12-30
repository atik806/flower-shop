import { after } from "next/server";
import { logAdmin } from "@/lib/audit.server";
import { json, requireStaff } from "@/lib/firebase/server-auth";
import { createManualOrder } from "@/lib/manual-orders.server";
import { channelLabel } from "@/lib/order-model";
import { OrderError } from "@/lib/orders.server";
import { sameOrigin } from "@/lib/security/guard";
import { readShopData } from "@/lib/shop-data.server";
import { notifyNewOrder } from "@/lib/telegram/notify.server";
import { firstIssue, manualOrderSchema } from "@/lib/validation";

/** Staff: add an order that came in by phone, WhatsApp, Facebook… */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireStaff(request);
  if (error) return error;
  const parsed = manualOrderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  try {
    const { order, repeated } = await createManualOrder(parsed.data, await readShopData(), caller.email ?? caller.uid);
    if (!repeated) {
      await logAdmin(request, caller, "order.create", order.id, `added by hand (${channelLabel[parsed.data.channel]}), ৳${order.total}`);
      after(() => notifyNewOrder(order));
    }
    return json({ id: order.id, repeated });
  } catch (error) {
    if (error instanceof OrderError) return json({ error: error.message }, error.status);
    console.error("[orders] add by hand", error);
    return json({ error: "We couldn't save the order. Please try again." }, 500);
  }
}
