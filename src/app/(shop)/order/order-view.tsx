"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PetalBurst } from "@/components/motion";
import OrderTimeline from "@/components/order-timeline";
import { formatPrice } from "@/lib/addons";
import { findAddon, useShopData } from "@/lib/shop-data";
import { formatDate, getSlot, relativeDayLabel } from "@/lib/delivery";
import { useAuth } from "@/lib/auth";
import { apiError, apiFetch } from "@/lib/firebase/fetch";
import { amountDue, lineDetail, orderLineInfo, paymentStatusLabel } from "@/lib/order-model";
import { ordersStore, rememberOrder, type Order } from "@/lib/shop-state";
import { useHydrated } from "@/lib/store";

const paymentLabel = { bkash: "bKash", nagad: "Nagad", card: "Card", cod: "Cash on delivery" } as const;

export default function OrderView() {
  const data = useShopData();
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  // Set by the payment gateway's return: paid, failed or cancelled.
  const paymentResult = params.get("payment");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const hydrated = useHydrated();
  const order = ordersStore.use().find((item) => item.id === id);
  const [openedAt] = useState(() => Date.now());
  const { user } = useAuth();
  const [lookedUp, setLookedUp] = useState(false);
  const key = order?.trackKey;

  // Keep the status fresh: the browser that placed the order uses its key; a signed-in owner their account.
  useEffect(() => {
    if (!id || user === undefined) return;
    let stop = false;
    const refresh = () =>
      apiFetch(`/api/orders/${encodeURIComponent(id)}`, { orderKey: key }).then(({ ok, data }) => {
        if (stop) return;
        if (ok && (data as { order?: Order }).order) rememberOrder((data as { order: Order }).order);
        setLookedUp(true);
      });
    void refresh();
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [id, key, user]);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-[900px] px-5 py-16" aria-busy="true">
        <div className="skeleton mx-auto h-24 w-24 rounded-full" />
        <div className="skeleton mx-auto mt-6 h-10 w-full max-w-80 rounded" />
      </div>
    );
  }

  if (!order && !lookedUp && id) {
    return (
      <div className="mx-auto max-w-[900px] px-5 py-16" aria-busy="true">
        <div className="skeleton mx-auto h-24 w-24 rounded-full" />
        <div className="skeleton mx-auto mt-6 h-10 w-full max-w-80 rounded" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <h1 className="display-font text-4xl font-bold text-ink">We couldn&apos;t find that order</h1>
        <p className="mt-3 text-sm text-muted">Sign in with the account that placed it, or track it with your order number and phone.</p>
        <Link href="/track" className="press mt-8 inline-block bg-rose px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-white">Track an order</Link>
      </div>
    );
  }

  const fresh = openedAt - new Date(order.placedAt).getTime() < 60_000;
  // bKash / Nagad sent by hand: the shop checks it, there is nothing to pay here.
  const manualWallet = Boolean(order.paymentFrom);
  // An order the shop added by hand is paid to the shop directly, not through this page.
  const needsPayment = !manualWallet && !order.channel && order.payment !== "cod" && (order.paymentStatus === "pending" || order.paymentStatus === "failed");

  const payNow = async () => {
    setPaying(true);
    setPayError("");
    const { ok, data } = await apiFetch(`/api/orders/${encodeURIComponent(order.id)}/pay`, { method: "POST", orderKey: order.trackKey });
    const url = (data as { paymentUrl?: string }).paymentUrl;
    if (ok && url) {
      window.location.assign(url);
      return;
    }
    setPaying(false);
    setPayError(apiError(data, "We couldn't start the payment. Please try again."));
  };

  return (
    <div className="mx-auto max-w-[1000px] px-5 pb-20 pt-12 lg:px-8">
      <div className="text-center">
        <div className="relative mx-auto h-24 w-24">
          {fresh && <PetalBurst />}
          <div className="animate-pop relative flex h-24 w-24 items-center justify-center rounded-full bg-sage text-sage-ink">
            <svg viewBox="0 0 24 24" width="44" height="44" className="check-draw" aria-hidden="true">
              <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <p className="animate-rise mt-7 text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink" style={{ animationDelay: "200ms" }}>Order {order.id} confirmed</p>
        <h1 className="animate-rise display-font mt-3 text-4xl font-bold tracking-[-0.03em] text-ink sm:text-5xl" style={{ animationDelay: "300ms" }}>
          Something lovely is on its way.
        </h1>
        <p className="animate-rise mx-auto mt-4 max-w-[480px] text-sm leading-6 text-muted" style={{ animationDelay: "400ms" }}>
          Thank you, {order.sender.name.split(" ")[0]}. Keep your order number, {order.id}, to track it. We&apos;ll WhatsApp you a photo of the arrangement before it leaves our studio.
        </p>
      </div>

      {needsPayment && (
        <section role="status" className="mx-auto mt-10 max-w-[620px] rounded-lg border border-rose/40 bg-blush px-6 py-5 text-center">
          <p className="font-semibold text-rose-ink">
            {paymentResult === "cancelled" ? "Payment cancelled." : order.paymentStatus === "failed" || paymentResult === "failed" ? "The payment didn't go through." : "Your order is waiting for payment."}
          </p>
          <p className="mt-1 text-sm text-muted">We start arranging your flowers once the payment is confirmed. Nothing has been charged.</p>
          {payError && <p className="mt-2 text-xs font-semibold text-rose-ink">{payError}</p>}
          <button type="button" disabled={paying} onClick={() => void payNow()} className="press mt-4 bg-rose px-7 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark disabled:opacity-70">
            {paying ? "Opening payment…" : `Pay ${formatPrice(order.total)} now`}
          </button>
        </section>
      )}
      {manualWallet && order.paymentStatus === "pending" && (
        <section role="status" className="mx-auto mt-10 max-w-[620px] rounded-lg border border-line bg-surface px-6 py-5 text-center">
          <p className="font-semibold text-ink">We&apos;re checking your {paymentLabel[order.payment]} payment.</p>
          <p className="mt-1 text-sm text-muted">
            {formatPrice(order.total)}{order.paymentRef && <> · TrxID <span className="font-mono font-semibold text-ink">{order.paymentRef}</span></>}. We start arranging your flowers once it&apos;s confirmed, usually within minutes.
          </p>
        </section>
      )}
      {manualWallet && order.paymentStatus === "failed" && (
        <section role="status" className="mx-auto mt-10 max-w-[620px] rounded-lg border border-rose/40 bg-blush px-6 py-5 text-center">
          <p className="font-semibold text-rose-ink">We couldn&apos;t find your {paymentLabel[order.payment]} payment.</p>
          <p className="mt-1 text-sm text-muted">Please call or WhatsApp us with your order number and transaction ID and we&apos;ll sort it out.</p>
        </section>
      )}
      {paymentResult === "paid" && order.paymentStatus === "paid" && (
        <p role="status" className="mx-auto mt-10 max-w-[620px] rounded-lg bg-sage px-6 py-4 text-center text-sm font-semibold text-sage-ink">Payment received. Thank you!</p>
      )}

      <div className="animate-rise mt-14 grid gap-8 md:grid-cols-[1fr_1.1fr]" style={{ animationDelay: "500ms" }}>
        <section className="rounded-lg border border-line bg-surface p-6 sm:p-8">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-rose-ink">Tracking</h2>
          <p className="display-font mt-2 text-xl font-semibold text-ink">
            {relativeDayLabel(order.delivery.date)}, {getSlot(order.delivery.slot, data.delivery)?.label.replace("Midnight surprise · ", "")}
          </p>
          <p className="text-xs text-subtle">{formatDate(order.delivery.date, "long")}</p>
          <div className="mt-7">
            <OrderTimeline order={order} />
          </div>
        </section>
        <section className="rounded-lg bg-cream p-6 sm:p-8">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-rose-ink">Details</h2>
          <ul className="mt-4 space-y-4">
            {order.lines.map((line) => {
              const info = orderLineInfo(line, data);
              return (
                <li key={line.id} className="flex gap-3">
                  {info.image ? <Image src={info.image} alt="" width={56} height={64} className="h-16 w-14 rounded object-cover" /> : <span className="h-16 w-14 shrink-0 rounded bg-blush" />}
                  <div className="text-xs">
                    <p className="display-font text-sm font-semibold text-ink">{line.qty} × {info.name}</p>
                    <p className="text-subtle">{lineDetail(info.size, line.addons.map((a) => findAddon(a, data)?.name ?? "Extra"))}</p>
                    {line.detail && <p className="text-subtle">{line.detail}</p>}
                    {line.message && <p className="mt-1 italic text-muted">“{line.message}”</p>}
                  </div>
                </li>
              );
            })}
          </ul>
          <dl className="mt-6 space-y-2 border-t border-line pt-5 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted">To</dt><dd className="text-right text-ink">{order.recipient.name}, {order.recipient.area}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Payment</dt><dd className="text-ink">{paymentLabel[order.payment]} · {paymentStatusLabel(order)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Delivery</dt><dd className="text-ink">{order.deliveryFee + order.surcharge === 0 ? "Free" : formatPrice(order.deliveryFee + order.surcharge)}</dd></div>
            {order.coupon && <div className="flex justify-between gap-4 font-semibold text-sale"><dt>Coupon {order.coupon.code}</dt><dd>−{formatPrice(order.coupon.discount)}</dd></div>}
            {!order.coupon && Boolean(order.discount) && <div className="flex justify-between gap-4 font-semibold text-sale"><dt>Discount</dt><dd>−{formatPrice(order.discount ?? 0)}</dd></div>}
            <div className="flex justify-between gap-4 border-t border-line pt-3 font-bold"><dt className="text-ink">Total</dt><dd className="text-ink">{formatPrice(order.total)}</dd></div>
            {Boolean(order.advance) && amountDue(order) > 0 && (
              <>
                <div className="flex justify-between gap-4"><dt className="text-muted">Paid in advance</dt><dd className="text-ink">−{formatPrice(order.advance ?? 0)}</dd></div>
                <div className="flex justify-between gap-4 font-bold"><dt className="text-ink">Still to pay</dt><dd className="text-ink">{formatPrice(amountDue(order))}</dd></div>
              </>
            )}
          </dl>
        </section>
      </div>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Link href="/shop" className="press bg-rose px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark">Continue shopping</Link>
        <Link href="/account" className="press border border-line-strong px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-ink hover:border-rose-ink">Your orders</Link>
      </div>
    </div>
  );
}
