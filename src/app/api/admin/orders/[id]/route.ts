import { after } from "next/server";
import { logAdmin } from "@/lib/audit.server";
import { refreshOrderMessage, removeOrderMessage } from "@/lib/telegram/notify.server";
import { json, requireAdmin, requireStaff } from "@/lib/firebase/server-auth";
import { deleteManualOrder, describeEdit, editManualOrder } from "@/lib/manual-orders.server";
import type { OrderStatus } from "@/lib/order-model";
import { describeOrderChange, isOrderId, OrderError, updateOrderAdmin } from "@/lib/orders.server";
import { sameOrigin } from "@/lib/security/guard";
import { readShopData } from "@/lib/shop-data.server";
import { firstIssue, manualOrderEditSchema, orderAdminPatchSchema } from "@/lib/validation";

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

/** Staff: save changes to an order that was added by hand. Website orders can't be edited. */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireStaff(request);
  if (error) return error;
  const id = (await params).id.toUpperCase();
  if (!isOrderId(id)) return json({ error: "Order not found." }, 404);
  const parsed = manualOrderEditSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  try {
    const result = await editManualOrder(id, parsed.data, await readShopData(), caller.email ?? caller.uid);
    if (!result) return json({ error: "Order not found." }, 404);
    await logAdmin(request, caller, "order.edit", id, describeEdit(result.before, result.order));
    after(() => refreshOrderMessage(id));
    return json({ id });
  } catch (error) {
    if (error instanceof OrderError) return json({ error: error.message }, error.status);
    console.error("[orders] edit", error);
    return json({ error: "We couldn't save the order. Please try again." }, 500);
  }
}

/** Admins: delete an order that was added by hand by mistake. Website orders can't be deleted. */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireAdmin(request);
  if (error) return error;
  const id = (await params).id.toUpperCase();
  if (!isOrderId(id)) return json({ error: "Order not found." }, 404);
  try {
    const order = await deleteManualOrder(id);
    if (!order) return json({ error: "Order not found." }, 404);
    await logAdmin(request, caller, "order.delete", id, `added by hand, ৳${order.total}`);
    after(() => removeOrderMessage(id));
    return json({ ok: true });
  } catch (error) {
    if (error instanceof OrderError) return json({ error: error.message }, error.status);
    console.error("[orders] delete", error);
    return json({ error: "We couldn't delete the order. Please try again." }, 500);
  }
}
