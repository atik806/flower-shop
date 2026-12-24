import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import type { Order } from "@/lib/order-model";
import { siteUrl } from "@/lib/site-url";
import { ORDER_SOURCES } from "@/lib/sourcing";

// Online payments through SSLCommerz (bKash, Nagad, Bangladeshi and international cards).
// Off until SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD are set; until then only cash on
// delivery is offered. SSLCOMMERZ_LIVE=true switches from the sandbox to real payments.

const storeId = () => process.env.SSLCOMMERZ_STORE_ID ?? "";
const storePassword = () => process.env.SSLCOMMERZ_STORE_PASSWORD ?? "";
const base = () => (process.env.SSLCOMMERZ_LIVE === "true" ? "https://securepay.sslcommerz.com" : "https://sandbox.sslcommerz.com");

export const onlinePaymentsEnabled = () => Boolean(storeId() && storePassword());

/** Start a payment for an order; returns the gateway page to send the customer to. */
export async function startPayment(order: Order): Promise<string> {
  const callback = (result: string) => `${siteUrl}/api/payments/sslcommerz/return?result=${result}`;
  const form = new URLSearchParams({
    store_id: storeId(),
    store_passwd: storePassword(),
    total_amount: order.total.toFixed(2),
    currency: "BDT",
    // A fresh transaction id per attempt (the order id plus a suffix), so a failed payment can be retried.
    tran_id: `${order.id}-${Date.now().toString(36).toUpperCase()}`,
    success_url: callback("success"),
    fail_url: callback("fail"),
    cancel_url: callback("cancel"),
    ipn_url: `${siteUrl}/api/payments/sslcommerz/ipn`,
    product_name: order.lines.map((line) => line.slug).join(", ").slice(0, 250) || "Flowers",
    product_category: "Flowers",
    product_profile: "physical-goods",
    num_of_item: String(order.lines.reduce((sum, line) => sum + line.qty, 0)),
    shipping_method: "Courier",
    ship_name: order.recipient.name,
    ship_add1: order.recipient.address,
    ship_city: "Dhaka",
    ship_postcode: "1200",
    ship_country: "Bangladesh",
    cus_name: order.sender.name,
    // SSLCommerz needs an email; the customer may not have given one.
    cus_email: order.sender.email || "orders@phoolghor.store",
    cus_phone: order.sender.phone,
    cus_add1: order.recipient.area,
    cus_city: "Dhaka",
    cus_country: "Bangladesh",
    value_a: order.id,
  });
  const response = await fetch(`${base()}/gwprocess/v4/api.php`, { method: "POST", body: form, signal: AbortSignal.timeout(15_000) });
  const result = (await response.json().catch(() => ({}))) as { status?: string; GatewayPageURL?: string; failedreason?: string };
  if (result.status !== "SUCCESS" || !result.GatewayPageURL?.startsWith("https://")) {
    throw new Error(`SSLCommerz init failed: ${result.failedreason ?? result.status ?? response.status}`);
  }
  return result.GatewayPageURL;
}

type Validation = {
  status?: string;
  tran_id?: string;
  amount?: string;
  currency?: string;
  bank_tran_id?: string;
  val_id?: string;
  /** "1" when SSLCommerz thinks the payment may be fraud (e.g. a stolen card). */
  risk_level?: string;
  risk_title?: string;
};

/**
 * Confirm a payment with SSLCommerz's validation API (never trust the browser's POST on its own),
 * then mark the order paid. Returns the order id it was for, if any.
 */
export async function confirmPayment(valId: string): Promise<{ orderId: string; paid: boolean } | null> {
  if (!/^[\w-]{4,80}$/.test(valId)) return null;
  const query = new URLSearchParams({ val_id: valId, store_id: storeId(), store_passwd: storePassword(), format: "json", v: "1" });
  const response = await fetch(`${base()}/validator/api/validationserverAPI.php?${query}`, { signal: AbortSignal.timeout(15_000) });
  const result = (await response.json().catch(() => ({}))) as Validation;
  const orderId = orderIdFromTran(result.tran_id ?? "");
  if (!orderId) return null;
  const valid = result.status === "VALID" || result.status === "VALIDATED";
  const db = adminDb();
  const ref = db.collection("orders").doc(orderId);
  const paid = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return false;
    const order = snap.data() as Order;
    if (order.paymentStatus === "paid") return true;
    // A repeated notice for a refunded payment must not bring it back to paid (or failed).
    if (order.paymentStatus === "refunded") return false;
    const amountOk = Math.abs(Number(result.amount) - order.total) < 0.01 && result.currency === "BDT";
    if (!valid || !amountOk) {
      if (!valid) tx.update(ref, { paymentStatus: "failed" });
      else console.error("[payments] amount mismatch", orderId, result.amount, order.total);
      return false;
    }
    // A risky payment still counts as paid (the money arrived), but the admin sees a warning and
    // should confirm with the customer before sending the flowers.
    const risky = String(result.risk_level ?? "0") === "1";
    tx.update(ref, {
      paymentStatus: "paid",
      paidAt: new Date().toISOString(),
      paymentRef: String(result.bank_tran_id ?? valId).slice(0, 80),
    });
    // Kept beside the order, not in it: customers can read their own orders.
    if (risky) {
      const paymentRisk = String(result.risk_title || "Marked risky by SSLCommerz").slice(0, 120);
      tx.set(db.collection(ORDER_SOURCES).doc(orderId), { orderId, placedAt: order.placedAt, paymentRisk }, { merge: true });
    }
    if (risky) console.warn("[payments] risky payment", orderId, result.risk_title);
    return true;
  });
  return { orderId, paid };
}

/** "PG-ABCD2345-LX3K9" → "PG-ABCD2345". */
export function orderIdFromTran(tranId: string) {
  return /^(PG-[A-Z0-9]{6,10})-[A-Z0-9]{1,12}$/.exec(tranId)?.[1] ?? null;
}
