import { after } from "next/server";
import { logAdmin } from "@/lib/audit.server";
import { refreshOrderMessage } from "@/lib/telegram/notify.server";
import { json, requireStaff } from "@/lib/firebase/server-auth";
import type { OrderStatus } from "@/lib/order-model";
import { describeOrderChange, isOrderId, updateOrderAdmin } from "@/lib/orders.server";
import { sameOrigin } from "@/lib/security/guard";
import { orderAdminPatchSchema } from "@/lib/validation";

/** Staff: move an order along, or record its payment (e.g. a bKash transfer checked by hand). */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireStaff(request);
  if (error) return error;
  const id = (await params).id.toUpperCase();
  if (!isOrderId(id)) return json({ error: "Order not found." }, 404);
  const parsed = orderAdminPatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Nothing to change." }, 400);
  const change = { status: parsed.data.status as OrderStatus | undefined, paymentStatus: parsed.data.paymentStatus };

  const before = await updateOrderAdmin(id, change);
  if (!before) return json({ error: "Order not found." }, 404);

  await logAdmin(request, caller, "order.update", id, describeOrderChange(before, change));
  // Keep the order's Telegram message in step (after the response, so the admin isn't kept waiting).
  after(() => refreshOrderMessage(id));
  return json({ ok: true });
}
