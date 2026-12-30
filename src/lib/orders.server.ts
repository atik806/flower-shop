import "server-only";
import { createHash, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { FieldValue, type Transaction } from "firebase-admin/firestore";
import { couponDiscount, normalizeCode, normalizeCoupon, type Coupon } from "@/lib/coupons";
import { addDays, availableSlots, dhakaNow, normalizeBdPhone, zoneForArea } from "@/lib/delivery";
import { adminDb } from "@/lib/firebase/admin";
import { callerFrom, requireOwner, type Caller } from "@/lib/firebase/server-auth";
import { cartAllSameDay, lineProblem, MAX_SAVED_ADDRESSES, orderCharges, orderSteps, type CartLine, type Order, type OrderStatus, type PaymentStatus, type Recipient } from "@/lib/order-model";
import { onlinePaymentsEnabled } from "@/lib/payments.server";
import { findProduct, sizeFor, walletAccount, walletLabel, type PaymentMethod, type ShopData, type WalletMethod } from "@/lib/shop-model";
import { normalizeSourcing, ORDER_SOURCES, SOURCING_DOC, type OrderSources } from "@/lib/sourcing";

export type OrderInput = {
  lines: CartLine[];
  delivery: { date: string; slot: string };
  sender: Order["sender"];
  recipient: Recipient;
  payment: PaymentMethod;
  /** bKash / Nagad sent by hand (no payment gateway): the customer's number and the TrxID from their SMS. */
  wallet?: { from: string; trxId: string } | null;
  couponCode?: string;
  /** Signed-in customers: add the recipient to their saved addresses under this label. */
  saveAddress?: { label: string } | null;
  /** The same for every try at one order, so sending it again doesn't make a second one. */
  requestKey?: string;
};

export class OrderError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

const str = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** Basket lines as sent by the browser, checked against the live catalogue. */
function cleanLines(value: unknown, data: ShopData): CartLine[] {
  if (!Array.isArray(value) || value.length === 0) throw new OrderError("Your basket is empty.");
  if (value.length > 30) throw new OrderError("Too many items in one order.");
  return value.map((item) => {
    const line = {
      id: str(item?.id, 64) || randomUUID(),
      slug: str(item?.slug, 80),
      sizeId: str(item?.sizeId, 20),
      addons: Array.isArray(item?.addons) ? [...new Set<string>(item.addons.filter((a: unknown) => typeof a === "string").map((a: string) => a.slice(0, 40)))].slice(0, 10) : [],
      message: str(item?.message, 300),
      qty: Math.floor(Number(item?.qty)),
    } as CartLine;
    if (!(line.qty >= 1 && line.qty <= 10)) throw new OrderError("Each item can be ordered 1 to 10 times.");
    const product = findProduct(line.slug, data);
    if (!product || !product.sizes.some((size) => size.id === line.sizeId)) throw new OrderError("An item in your basket is no longer available.");
    // Size choices off: the line is sold at the product's one price.
    line.sizeId = sizeFor(product, line.sizeId, data).id;
    const problem = lineProblem(line, data);
    if (problem) throw new OrderError(problem);
    return line;
  });
}

/** Check the whole order the way the checkout does, then price it from the server's own data. */
export function validateOrder(input: OrderInput, data: ShopData) {
  const lines = cleanLines(input?.lines, data);
  const date = str(input?.delivery?.date, 10);
  const slot = str(input?.delivery?.slot, 30);
  const recipient: Recipient = {
    name: str(input?.recipient?.name, 80),
    phone: normalizeBdPhone(str(input?.recipient?.phone, 20)) ?? "",
    area: str(input?.recipient?.area, 60),
    address: str(input?.recipient?.address, 300),
    landmark: str(input?.recipient?.landmark, 120),
  };
  const rawSenderPhone = str(input?.sender?.phone, 20).replace(/[\s-]/g, "");
  const sender: Order["sender"] = {
    name: str(input?.sender?.name, 80),
    phone: normalizeBdPhone(rawSenderPhone) ?? rawSenderPhone,
    email: str(input?.sender?.email, 120).toLowerCase(),
    anonymous: input?.sender?.anonymous === true,
  };
  const payment = input?.payment;

  if (recipient.name.length < 2) throw new OrderError("Enter the recipient's name.");
  if (!recipient.phone) throw new OrderError("Enter a valid Bangladeshi mobile number for the recipient.");
  const zone = zoneForArea(recipient.area, data.delivery);
  if (!zone) throw new OrderError("Choose the delivery area.");
  if (recipient.address.length < 8) throw new OrderError("Enter the full delivery address.");
  if (sender.name.length < 2) throw new OrderError("Enter your name.");
  if (!normalizeBdPhone(sender.phone) && !/^\+\d{8,15}$/.test(sender.phone)) throw new OrderError("Enter a valid mobile number for yourself.");
  // Email is optional (updates also go by phone); if given it must look right.
  if (sender.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(sender.email)) throw new OrderError("Check your email address.");
  if (!payment || !data.payments[payment]) throw new OrderError("That payment method isn't available.");
  // Without a payment gateway, bKash / Nagad work by sending money to the shop's number by hand.
  let wallet: { method: WalletMethod; from: string; to: string; trxId: string } | null = null;
  if (payment !== "cod" && !onlinePaymentsEnabled()) {
    const account = walletAccount(payment, data);
    if (!account) throw new OrderError("Online payment isn't available yet. Please choose cash on delivery.");
    const name = walletLabel[payment as WalletMethod];
    const from = normalizeBdPhone(str(input?.wallet?.from, 20));
    const trxId = str(input?.wallet?.trxId, 30).replace(/[\s-]/g, "").toUpperCase();
    if (!from) throw new OrderError(`Enter the ${name} number you sent the money from.`);
    if (!/^[A-Z0-9]{6,20}$/.test(trxId)) throw new OrderError(`Enter the transaction ID (TrxID) from your ${name} message.`);
    wallet = { method: payment as WalletMethod, from, to: account.number, trxId };
  }
  if (payment === "cod" && !zone.cod) throw new OrderError(`Cash on delivery isn't available in ${zone.label}.`);

  const now = new Date();
  const today = dhakaNow(now).date;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > addDays(today, data.delivery.bookableDays)) throw new OrderError("Choose a delivery date.");
  if (!availableSlots(date, cartAllSameDay(lines, data), now, data.delivery).some((s) => s.id === slot)) {
    throw new OrderError("That delivery time is no longer available. Please choose another.");
  }
  if (zone.id === "outer" && slot === "midnight") throw new OrderError("Midnight delivery is available in Dhaka city only.");

  return { lines, recipient, sender, payment, wallet, delivery: { date, slot }, charges: orderCharges(lines, recipient.area, slot, data) };
}

/** Phone numbers that already got a welcome discount (one welcome gift per person, not per Google account). */
const welcomePhoneRef = (phone: string) => adminDb().doc(`welcomePhones/${phone}`);

/** Everything the coupon rules need about the customer, read inside a transaction. */
async function couponCheck(tx: Transaction, code: string, lines: CartLine[], data: ShopData, account: Caller | null, phones: string[] = []) {
  // Only Google accounts count as signed in here: email/password ones can be made in bulk by a script.
  const caller = account?.google ? account : null;
  const db = adminDb();
  const couponRef = db.collection("coupons").doc(code);
  const usesRef = caller ? db.doc(`users/${caller.uid}/couponUses/${code}`) : null;
  const userRef = caller ? db.doc(`users/${caller.uid}`) : null;
  const [couponSnap, usesSnap, userSnap] = await Promise.all([
    tx.get(couponRef),
    usesRef ? tx.get(usesRef) : Promise.resolve(null),
    userRef ? tx.get(userRef) : Promise.resolve(null),
  ]);
  const coupon = couponSnap.exists ? normalizeCoupon({ ...(couponSnap.data() as Coupon), code }) : undefined;
  let result = couponDiscount(coupon, lines, data, {
    signedIn: Boolean(caller),
    uses: (usesSnap?.data()?.count as number | undefined) ?? 0,
    welcomeCode: userSnap?.data()?.welcomeCode as string | undefined,
  });
  // The welcome gift is for a first order: not for accounts that ordered before, nor for a phone
  // number (sender or recipient) that already had one on another account.
  const welcomePhones = coupon?.welcome ? [...new Set(phones.filter(Boolean))] : [];
  if (result.ok && coupon?.welcome && caller) {
    const [earlier, ...phoneSnaps] = await Promise.all([
      tx.get(db.collection("orders").where("uid", "==", caller.uid).limit(1)),
      ...welcomePhones.map((phone) => tx.get(welcomePhoneRef(phone))),
    ]);
    if (!earlier.empty || phoneSnaps.some((snap) => snap.exists)) {
      result = { ok: false, error: "The welcome code is for your first order only." };
    }
  }
  return { result, couponRef, usesRef, welcomePhones: result.ok ? welcomePhones : [] };
}

/** Check a coupon for the checkout's "Apply" button (no changes are made). */
export async function previewCoupon(codeInput: string, lines: CartLine[], data: ShopData, caller: Caller | null) {
  const code = normalizeCode(codeInput);
  if (!code) return { ok: false as const, error: "Enter a code." };
  return adminDb().runTransaction(async (tx) => (await couponCheck(tx, code, lines, data, caller)).result, { readOnly: true });
}

// Order numbers: PG- and 8 characters from 32 easy-to-read ones (no I, O, 0, 1), about a trillion
// possibilities, so they can't be guessed. Older orders keep their 6-digit numbers.
const ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newOrderId() {
  return `PG-${Array.from({ length: 8 }, () => ID_ALPHABET[randomInt(ID_ALPHABET.length)]).join("")}`;
}
/** The order number a request key always leads to, so a repeated request finds its order. */
export function orderIdFor(requestKey: string) {
  return `PG-${Array.from(createHash("sha256").update(requestKey).digest().subarray(0, 8), (byte) => ID_ALPHABET[byte % ID_ALPHABET.length]).join("")}`;
}
export const isOrderId = (id: string) => /^PG-(\d{6}|[A-HJ-NP-Z2-9]{8})$/.test(id);

/**
 * Create the order: price it, use the coupon (counted atomically) and save it.
 * `repeated`: this request was already answered with an order (the customer's connection dropped
 * and they tried again), which is returned as it is. The request key is that order's `trackKey`,
 * the secret of the browser that placed it, so nobody else can get an order back this way.
 */
export async function createOrder(input: OrderInput, data: ShopData, caller: Caller | null): Promise<{ order: Order; repeated: boolean }> {
  const { requestKey } = input;
  const db = adminDb();
  const requestedId = requestKey ? orderIdFor(requestKey) : null;
  // Looked up before the checks: the coupon, TrxID or delivery slot may be used up by now, by this very order.
  if (requestKey && requestedId) {
    const earlier = await getOrder(requestedId);
    if (earlier && sameKey(requestKey, earlier.trackKey)) return { order: earlier, repeated: true };
  }

  const valid = validateOrder(input, data);
  const code = input.couponCode ? normalizeCode(String(input.couponCode)) : "";

  const { order, repeated } = await db.runTransaction(async (tx) => {
    // Again inside the transaction: the first try may still have been on its way.
    const earlier = requestedId ? ((await tx.get(db.collection("orders").doc(requestedId))).data() as Order | undefined) : undefined;
    if (requestKey && earlier && sameKey(requestKey, earlier.trackKey)) return { order: earlier, repeated: true };

    let discount = 0;
    let couponWrites: (() => void) | null = null;
    if (code) {
      const { result, couponRef, usesRef, welcomePhones } = await couponCheck(tx, code, valid.lines, data, caller, [valid.sender.phone, valid.recipient.phone]);
      if (!result.ok) throw new OrderError(`Coupon ${code}: ${result.error}`);
      discount = result.discount;
      couponWrites = () => {
        tx.update(couponRef, { usedCount: FieldValue.increment(1) });
        if (usesRef) tx.set(usesRef, { count: FieldValue.increment(1), lastUsedAt: FieldValue.serverTimestamp() }, { merge: true });
        for (const phone of welcomePhones) tx.set(welcomePhoneRef(phone), { code, uid: caller?.uid ?? null, at: FieldValue.serverTimestamp() });
      };
    }

    // Where each item is bought (admin only; kept beside the order, not in it, so customers never see it).
    const sourcing = normalizeSourcing((await tx.get(db.doc(SOURCING_DOC))).data());

    // A bKash / Nagad transaction id pays for one order only.
    const walletRef = valid.wallet ? db.doc(`walletPayments/${valid.wallet.method}_${valid.wallet.trxId}`) : null;
    if (walletRef && (await tx.get(walletRef)).exists) {
      throw new OrderError(`That transaction ID was already used for another order. Check the TrxID in your ${walletLabel[valid.wallet!.method]} message.`);
    }

    // Pick an unused order number.
    let id = requestedId ?? newOrderId();
    for (let tries = 0; tries < 5 && (await tx.get(db.collection("orders").doc(id))).exists; tries++) id = newOrderId();

    const { subtotal, deliveryFee, surcharge } = valid.charges;
    const next: Order = {
      id,
      placedAt: new Date().toISOString(),
      lines: valid.lines.map((line) => {
        // Keep a copy of what was bought, so the order still reads properly if the product is deleted later.
        const product = findProduct(line.slug, data);
        const image = product?.images[0];
        // No size label when size choices are off: the customer never picked one.
        const sizeLabel = data.sizeChoice ? product?.sizes.find((size) => size.id === line.sizeId)?.label : undefined;
        return {
          ...line,
          ...(product ? { name: product.name } : {}),
          ...(sizeLabel ? { sizeLabel } : {}),
          // Uploaded photos are large data URLs; keep only normal image paths on the order.
          ...(image && !image.startsWith("data:") ? { image } : {}),
        };
      }),
      delivery: valid.delivery,
      sender: valid.sender,
      recipient: valid.recipient,
      payment: valid.payment,
      paymentStatus: valid.payment === "cod" ? "cod" : "pending",
      ...(valid.wallet ? { paymentRef: valid.wallet.trxId, paymentFrom: valid.wallet.from, paymentTo: valid.wallet.to } : {}),
      subtotal,
      deliveryFee,
      surcharge,
      discount,
      ...(code && discount > 0 ? { coupon: { code, discount } } : {}),
      total: Math.max(0, subtotal + deliveryFee + surcharge - discount),
      status: 0,
      ...(caller ? { uid: caller.uid } : {}),
      trackKey: requestKey ?? randomUUID(),
    };
    couponWrites?.();
    tx.create(db.collection("orders").doc(id), next);
    if (walletRef) tx.create(walletRef, { orderId: id, at: FieldValue.serverTimestamp() });
    const sources: OrderSources = {
      orderId: id,
      placedAt: next.placedAt,
      lines: valid.lines.map((line) => {
        const product = findProduct(line.slug, data);
        const source = sourcing.products[line.slug];
        return {
          lineId: line.id,
          slug: line.slug,
          name: product?.name ?? line.slug,
          size: product?.sizes.find((size) => size.id === line.sizeId)?.label ?? line.sizeId,
          qty: line.qty,
          shop: source?.shop ?? "",
          ...(source?.phone ? { phone: source.phone } : {}),
          ...(source?.note ? { note: source.note } : {}),
        };
      }),
    };
    tx.create(db.collection(ORDER_SOURCES).doc(id), sources);
    return { order: next, repeated: false };
  });

  if (!repeated && caller && input.saveAddress) {
    const label = str(input.saveAddress.label, 40) || valid.recipient.name;
    const userRef = db.doc(`users/${caller.uid}`);
    await db
      .runTransaction(async (tx) => {
        const saved = ((await tx.get(userRef)).data()?.addresses ?? []) as Recipient[];
        // Same limit as the account page (it can't save a longer list), and no duplicates.
        const same = (a: Recipient) => a.phone === valid.recipient.phone && a.address === valid.recipient.address && a.area === valid.recipient.area;
        if (saved.length >= MAX_SAVED_ADDRESSES || saved.some(same)) return;
        tx.set(userRef, { addresses: FieldValue.arrayUnion({ id: randomUUID(), label, ...valid.recipient }) }, { merge: true });
      })
      .catch((error) => console.error("[orders] save address", error));
  }
  return { order, repeated };
}

/**
 * Admin change to an order (admin panel or the Telegram buttons): move its status and/or record its
 * payment. Returns the order as it was before, or null when there is no such order.
 * A cash-on-delivery order can only be marked paid (it has no online payment to fail or refund).
 */
export async function updateOrderAdmin(id: string, change: { status?: OrderStatus; paymentStatus?: Exclude<PaymentStatus, "cod"> }) {
  const db = adminDb();
  const ref = db.collection("orders").doc(id);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return null;
    const order = snap.data() as Order;
    const { status, paymentStatus } = change;
    if (paymentStatus && order.payment === "cod" && paymentStatus !== "paid") return order;
    tx.update(ref, {
      ...(status !== undefined ? { status } : {}),
      ...(paymentStatus ? { paymentStatus, ...(paymentStatus === "paid" ? { paidAt: new Date().toISOString() } : {}) } : {}),
    });
    return order;
  });
}

/** "status → Delivered; payment pending → paid" for the audit log. */
export function describeOrderChange(before: Order, change: { status?: OrderStatus; paymentStatus?: PaymentStatus }) {
  return [
    change.status !== undefined ? `status → ${orderSteps[change.status]}` : "",
    change.paymentStatus ? `payment ${before.paymentStatus ?? "unset"} → ${change.paymentStatus}` : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export async function getOrder(rawId: string) {
  const id = rawId.trim().toUpperCase();
  if (!isOrderId(id)) return null;
  const snap = await adminDb().collection("orders").doc(id).get();
  return snap.exists ? (snap.data() as Order) : null;
}

export const sameKey = (a: string, b: string | undefined) => {
  // Compare lengths in bytes: timingSafeEqual throws when they differ.
  const x = Buffer.from(a);
  const y = Buffer.from(b ?? "");
  return y.length > 0 && x.length === y.length && timingSafeEqual(x, y);
};

/** Who may read this order: the browser that placed it (X-Order-Key: trackKey), its signed-in customer or the shop owner. */
export async function orderForRequest(request: Request, id: string): Promise<Order | null> {
  const key = request.headers.get("x-order-key") ?? "";
  const [order, caller] = await Promise.all([getOrder(id), callerFrom(request)]);
  if (!order) return null;
  if (key && sameKey(key, order.trackKey)) return order;
  if (caller && caller.uid === order.uid) return order;
  // The shop owner, with the same session and authenticator-app checks as the admin panel.
  return caller?.admin && !(await requireOwner(request)).error ? order : null;
}

