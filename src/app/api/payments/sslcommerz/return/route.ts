import { after } from "next/server";
import { refreshOrderMessage } from "@/lib/telegram/notify.server";
import { confirmPayment, onlinePaymentsEnabled, orderIdFromTran } from "@/lib/payments.server";
import { rateLimit, clientIp } from "@/lib/security/rate-limit";
import { siteUrl } from "@/lib/site-url";

/**
 * Where SSLCommerz sends the customer's browser back (a form POST from the gateway's page).
 * The posted fields are only a hint: a success is confirmed with SSLCommerz's validation API.
 * A fail/cancel return changes nothing (anyone could post one): the order stays unpaid and the
 * customer can try again from the order page.
 */
export async function POST(request: Request) {
  const result = new URL(request.url).searchParams.get("result");
  const form = await request.formData().catch(() => null);
  const tranId = String(form?.get("tran_id") ?? "");
  const valId = String(form?.get("val_id") ?? "");
  let orderId = orderIdFromTran(tranId);
  let outcome = "failed";

  const limited = !(await rateLimit("pay-return", clientIp(request), { limit: 20, windowSeconds: 10 * 60 })).ok;
  if (onlinePaymentsEnabled() && !limited) {
    try {
      if (result === "success" && valId) {
        const confirmed = await confirmPayment(valId);
        if (confirmed) {
          orderId = confirmed.orderId;
          outcome = confirmed.paid ? "paid" : "failed";
          after(() => refreshOrderMessage(confirmed.orderId));
        }
      } else if (result === "cancel") {
        outcome = "cancelled";
      }
    } catch (error) {
      console.error("[payments] return", error);
    }
  }
  const target = orderId ? `/order?id=${encodeURIComponent(orderId)}&payment=${outcome}` : "/track";
  // 303: the browser follows with a GET.
  return Response.redirect(`${siteUrl}${target}`, 303);
}
