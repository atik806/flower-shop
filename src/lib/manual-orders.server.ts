import "server-only";
import { randomUUID } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { addDays, dhakaNow, getSlot, normalizeBdPhone } from "@/lib/delivery";
import { adminDb } from "@/lib/firebase/admin";
import { CUSTOM_SLUG, type Order, type OrderLine, type OrderStatus } from "@/lib/order-model";
import { getOrder, newOrderId, OrderError, orderIdFor, sameKey } from "@/lib/orders.server";
import { findAddon, findProduct, isWallet, walletLabel, type ShopData, type WalletMethod } from "@/lib/shop-model";
import { normalizeSourcing, ORDER_SOURCES, SOURCING_DOC, type OrderLineSource, type OrderSources } from "@/lib/sourcing";
import type { ManualOrderInput } from "@/lib/validation";

// Orders the team adds by hand (phone call, WhatsApp, Facebook…). Unlike the checkout, the team's
// word is final: prices, delivery charge, area and time are what they agreed with the customer, so
// sold-out products, the same-day cut-off and the zone rules don't apply. Works while the shop is closed.

/** How far back and ahead an order added by hand can be delivered. */
export const MANUAL_DAYS_BACK = 60;
export const MANUAL_DAYS_AHEAD = 365;

/** The wallet a hand-typed TrxID belongs to. An advance on a cash order comes by bKash. */
const trxWallet = (order: Pick<Order, "payment">): WalletMethod => (isWallet(order.payment) ? order.payment : "bkash");
const walletDoc = (method: WalletMethod, trxId: string) => adminDb().doc(`walletPayments/${method}_${trxId}`);

function customerPhone(value: string, who: string) {
  const raw = value.replace(/[\s-]/g, "");
  const phone = normalizeBdPhone(raw) ?? raw;
  // Customers abroad order for family in Dhaka, so foreign numbers with a country code are fine.
  if (!normalizeBdPhone(phone) && !/^\+\d{8,15}$/.test(phone)) throw new OrderError(`Enter a valid mobile number for ${who}.`);
  return phone;
}

function validate(input: ManualOrderInput, data: ShopData) {
  const { sender, recipient, delivery } = input;
  if (sender.name.length < 2) throw new OrderError("Enter the customer's name.");
  const senderPhone = customerPhone(sender.phone, "the customer");
  if (sender.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(sender.email)) throw new OrderError("Check the customer's email address.");
  if (recipient.name.length < 2) throw new OrderError("Enter the recipient's name.");
  const recipientPhone = customerPhone(recipient.phone, "the recipient");
  if (recipient.area.length < 2) throw new OrderError("Choose the delivery area.");
  if (recipient.address.length < 5) throw new OrderError("Enter the delivery address.");

  const today = dhakaNow().date;
  // 31 February rolls over to March, so it doesn't come back as it was typed.
  const real = !Number.isNaN(Date.parse(`${delivery.date}T00:00:00Z`)) && addDays(delivery.date, 0) === delivery.date;
  if (!real || delivery.date < addDays(today, -MANUAL_DAYS_BACK) || delivery.date > addDays(today, MANUAL_DAYS_AHEAD)) {
    throw new OrderError("Check the delivery date.");
  }
  if (!getSlot(delivery.slot, data.delivery)) throw new OrderError("Choose the delivery time.");

  const lines: OrderLine[] = input.lines.map((line) => {
    if (line.kind === "custom") {
      return { id: randomUUID(), slug: CUSTOM_SLUG, sizeId: "classic", addons: [], message: line.message, qty: line.qty, name: line.name, price: line.price, ...(line.detail ? { detail: line.detail } : {}) };
    }
    const product = findProduct(line.slug, data);
    const size = product?.sizes.find((item) => item.id === line.sizeId) ?? product?.sizes[0];
    if (!product || !size) throw new OrderError("A product on this order was deleted. Pick it again.");
    const addons = [...new Set(line.addons)];
    if (addons.some((id) => !findAddon(id, data))) throw new OrderError("An extra on this order was deleted. Pick the extras again.");
    const image = product.images[0];
    return {
      id: randomUUID(),
      slug: product.slug,
      sizeId: size.id,
      addons,
      message: line.message,
      qty: line.qty,
      price: line.price,
      name: product.name,
      ...(data.sizeChoice ? { sizeLabel: size.label } : {}),
      // Uploaded photos are large data URLs; keep only normal image paths on the order.
      ...(image && !image.startsWith("data:") ? { image } : {}),
    };
  });

  const subtotal = lines.reduce((sum, line) => sum + (line.price ?? 0) * line.qty, 0);
  if (input.discount > subtotal) throw new OrderError("The discount is more than the items cost.");
  const total = subtotal + input.deliveryFee - input.discount;
  if (input.received > total) throw new OrderError("The amount received is more than the total.");
  const trxId = input.trxId.replace(/[\s-]/g, "").toUpperCase();
  if (trxId && !/^[A-Z0-9]{6,20}$/.test(trxId)) throw new OrderError("Check the transaction ID (TrxID), or leave it empty.");
  if (trxId && input.received === 0) throw new OrderError("Enter the amount received with that transaction ID.");

  return {
    lines,
    subtotal,
    total,
    trxId,
    sender: { ...sender, phone: senderPhone },
    recipient: { ...recipient, phone: recipientPhone },
  };
}

/** Save an order added by hand. `repeated`: this form was already saved (the connection dropped and it was sent again). */
export async function createManualOrder(input: ManualOrderInput, data: ShopData, addedBy: string): Promise<{ order: Order; repeated: boolean }> {
  const db = adminDb();
  const orders = db.collection("orders");
  const requestedId = orderIdFor(input.requestKey);
  const earlier = await getOrder(requestedId);
  if (earlier && sameKey(input.requestKey, earlier.trackKey)) return { order: earlier, repeated: true };

  const valid = validate(input, data);
  const paid = input.received >= valid.total;

  return db.runTransaction(async (tx) => {
    // Again inside the transaction: the first try may still have been on its way.
    const saved = (await tx.get(orders.doc(requestedId))).data() as Order | undefined;
    if (saved && sameKey(input.requestKey, saved.trackKey)) return { order: saved, repeated: true };

    const sourcing = normalizeSourcing((await tx.get(db.doc(SOURCING_DOC))).data());

    // A transaction id pays for one order only, on the website and here.
    const method = trxWallet(input);
    const walletRef = valid.trxId ? walletDoc(method, valid.trxId) : null;
    if (walletRef) {
      const used = (await tx.get(walletRef)).data() as { orderId?: string } | undefined;
      if (used) throw new OrderError(`That ${walletLabel[method]} transaction ID is already on order ${used.orderId ?? "another order"}.`);
    }

    let id = requestedId;
    for (let tries = 0; tries < 5 && (await tx.get(orders.doc(id))).exists; tries++) id = newOrderId();

    const placedAt = new Date().toISOString();
    const order: Order = {
      id,
      placedAt,
      channel: input.channel,
      lines: valid.lines,
      delivery: input.delivery,
      sender: valid.sender,
      recipient: valid.recipient,
      payment: input.payment,
      paymentStatus: paid ? "paid" : input.payment === "cod" ? "cod" : "pending",
      ...(paid ? { paidAt: placedAt } : input.received > 0 ? { advance: input.received } : {}),
      ...(valid.trxId ? { paymentRef: valid.trxId } : {}),
      subtotal: valid.subtotal,
      deliveryFee: input.deliveryFee,
      surcharge: 0,
      discount: input.discount,
      total: valid.total,
      status: input.status as OrderStatus,
      trackKey: input.requestKey,
    };
    tx.create(orders.doc(id), order);
    if (walletRef) tx.create(walletRef, { orderId: id, at: FieldValue.serverTimestamp() });

    // Team only, beside the order: where to buy each item, the note and who added it.
    const sources: OrderSources = {
      orderId: id,
      placedAt,
      addedBy,
      ...(input.note ? { note: input.note } : {}),
      lines: valid.lines.map((line, index): OrderLineSource => {
        const typed = input.lines[index];
        const source = typed.kind === "custom" ? { shop: typed.shop, phone: typed.shopPhone, note: "" } : sourcing.products[line.slug];
        return {
          lineId: line.id,
          slug: line.slug,
          name: line.name ?? line.slug,
          size: line.sizeLabel ?? "",
          qty: line.qty,
          shop: source?.shop ?? "",
          ...(source?.phone ? { phone: source.phone } : {}),
          ...(source?.note ? { note: source.note } : {}),
        };
      }),
    };
    tx.create(db.collection(ORDER_SOURCES).doc(id), sources);
    return { order, repeated: false };
  });
}

/** Delete an order that was added by hand (a typing mistake or a test). Orders from the website can't be deleted. */
export async function deleteManualOrder(id: string) {
  const db = adminDb();
  const ref = db.collection("orders").doc(id);
  return db.runTransaction(async (tx) => {
    const order = (await tx.get(ref)).data() as Order | undefined;
    if (!order) return null;
    if (!order.channel) throw new OrderError("Only orders added by hand can be deleted.", 409);
    // Free the transaction id, so the order can be typed in again.
    const walletRef = order.paymentRef ? walletDoc(trxWallet(order), order.paymentRef) : null;
    const ownsTrx = walletRef ? (await tx.get(walletRef)).data()?.orderId === id : false;
    tx.delete(ref);
    tx.delete(db.collection(ORDER_SOURCES).doc(id));
    if (walletRef && ownsTrx) tx.delete(walletRef);
    return order;
  });
}
