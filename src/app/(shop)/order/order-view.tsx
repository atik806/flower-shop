"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PetalBurst } from "@/components/motion";
import OrderTimeline from "@/components/order-timeline";
import { formatPrice } from "@/lib/addons";
import { findAddon, findProduct, useShopData } from "@/lib/shop-data";
import { formatDate, getSlot, relativeDayLabel } from "@/lib/delivery";
import { useAuth } from "@/lib/auth";
import { apiFetch } from "@/lib/firebase/fetch";
import { ordersStore, rememberOrder, type Order } from "@/lib/shop-state";
import { useHydrated } from "@/lib/store";

const paymentLabel = { bkash: "bKash", nagad: "Nagad", card: "Card", cod: "Cash on delivery" } as const;

export default function OrderView() {
  const data = useShopData();
  const id = useSearchParams().get("id") ?? "";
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
      apiFetch(`/api/orders/${encodeURIComponent(id)}${key ? `?key=${encodeURIComponent(key)}` : ""}`).then(({ ok, data }) => {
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
        <div className="skeleton mx-auto mt-6 h-10 w-80 rounded" />
      </div>
    );
  }

  if (!order && !lookedUp) {
    return (
      <div className="mx-auto max-w-[900px] px-5 py-16" aria-busy="true">
        <div className="skeleton mx-auto h-24 w-24 rounded-full" />
        <div className="skeleton mx-auto mt-6 h-10 w-80 rounded" />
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
              const product = findProduct(line.slug, data);
              if (!product) return null;
              return (
                <li key={line.id} className="flex gap-3">
                  <Image src={product.images[0]} alt="" width={56} height={64} className="h-16 w-14 rounded object-cover" />
                  <div className="text-xs">
                    <p className="display-font text-sm font-semibold text-ink">{line.qty} × {product.name}</p>
                    <p className="text-subtle">{product.sizes.find((s) => s.id === line.sizeId)?.label}{line.addons.length > 0 && ` + ${line.addons.map((a) => findAddon(a, data)?.name).join(", ")}`}</p>
                    {line.message && <p className="mt-1 italic text-muted">“{line.message}”</p>}
                  </div>
                </li>
              );
            })}
          </ul>
          <dl className="mt-6 space-y-2 border-t border-line pt-5 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted">To</dt><dd className="text-right text-ink">{order.recipient.name}, {order.recipient.area}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Paid with</dt><dd className="text-ink">{paymentLabel[order.payment]}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Delivery</dt><dd className="text-ink">{order.deliveryFee + order.surcharge === 0 ? "Free" : formatPrice(order.deliveryFee + order.surcharge)}</dd></div>
            {order.coupon && <div className="flex justify-between gap-4 font-semibold text-sale"><dt>Coupon {order.coupon.code}</dt><dd>−{formatPrice(order.coupon.discount)}</dd></div>}
            <div className="flex justify-between gap-4 border-t border-line pt-3 font-bold"><dt className="text-ink">Total</dt><dd className="text-ink">{formatPrice(order.total)}</dd></div>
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
