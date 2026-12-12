import { logAdmin } from "@/lib/audit.server";
import { adminDb } from "@/lib/firebase/admin";
import { json, requireAdmin } from "@/lib/firebase/server-auth";
import { orderSteps, type Order } from "@/lib/order-model";
import { isOrderId } from "@/lib/orders.server";
import { sameOrigin } from "@/lib/security/guard";
import { orderAdminPatchSchema } from "@/lib/validation";

/** Admin: move an order along, or record its payment (e.g. a bKash transfer checked by hand). */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireAdmin(request);
  if (error) return error;
  const id = (await params).id.toUpperCase();
  if (!isOrderId(id)) return json({ error: "Order not found." }, 404);
  const parsed = orderAdminPatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Nothing to change." }, 400);
  const { status, paymentStatus } = parsed.data;

  const db = adminDb();
  const ref = db.collection("orders").doc(id);
  const before = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return null;
    const order = snap.data() as Order;
    if (paymentStatus && order.payment === "cod" && paymentStatus !== "paid") return order;
    tx.update(ref, {
      ...(status !== undefined ? { status } : {}),
      ...(paymentStatus ? { paymentStatus, ...(paymentStatus === "paid" ? { paidAt: new Date().toISOString() } : {}) } : {}),
    });
    return order;
  });
  if (!before) return json({ error: "Order not found." }, 404);

  const changes = [
    status !== undefined ? `status → ${orderSteps[status]}` : "",
    paymentStatus ? `payment ${before.paymentStatus ?? "unset"} → ${paymentStatus}` : "",
  ].filter(Boolean);
  await logAdmin(request, caller, "order.update", id, changes.join("; "));
  return json({ ok: true });
}
