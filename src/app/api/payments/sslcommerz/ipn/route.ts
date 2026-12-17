import { after } from "next/server";
import { refreshOrderMessage } from "@/lib/telegram/notify.server";
import { confirmPayment, onlinePaymentsEnabled } from "@/lib/payments.server";

/**
 * SSLCommerz's server-to-server notice (IPN), sent even if the customer closes the browser before
 * coming back. Confirmed with the validation API before anything changes.
 */
export async function POST(request: Request) {
  if (!onlinePaymentsEnabled()) return new Response("disabled", { status: 404 });
  const form = await request.formData().catch(() => null);
  const valId = String(form?.get("val_id") ?? "");
  if (!valId) return new Response("missing val_id", { status: 400 });
  try {
    const result = await confirmPayment(valId);
    if (result) after(() => refreshOrderMessage(result.orderId));
    return new Response(result ? (result.paid ? "paid" : "not paid") : "unknown", { status: 200 });
  } catch (error) {
    console.error("[payments] ipn", error);
    return new Response("error", { status: 500 });
  }
}
