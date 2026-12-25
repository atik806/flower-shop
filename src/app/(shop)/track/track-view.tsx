"use client";

import Link from "next/link";
import { useState } from "react";
import { TruckIcon } from "@/components/icons";
import OrderTimeline from "@/components/order-timeline";
import { phoneLink, whatsappLink } from "@/lib/contact-links";
import { formatDate, getSlot, normalizeBdPhone } from "@/lib/delivery";
import { useShopData } from "@/lib/shop-data";
import { apiFetch } from "@/lib/firebase/fetch";
import { findOrder, rememberOrder, type Order } from "@/lib/shop-state";

export default function TrackView() {
  const [id, setId] = useState("");
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<Order | null>(null);
  const { contact } = useShopData().content;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const { ok, data } = await apiFetch("/api/orders/lookup", { method: "POST", json: { id: id.trim(), phone: normalizeBdPhone(phone) ?? phone } });
    setBusy(false);
    const order = (data as { order?: Order }).order;
    if (!ok || !order) {
      setResult(null);
      setError("We couldn't find an order with that number and phone. Check your order number, or contact us.");
      return;
    }
    setError("");
    // The lookup only answers with the delivery status (no addresses or contact details). If this
    // browser placed the order, update its own full copy with the new status.
    const mine = findOrder(order.id);
    if (mine) rememberOrder({ ...mine, status: order.status, paymentStatus: order.paymentStatus });
    setResult(order);
  };

  return (
    <div className="mx-auto max-w-[720px] px-5 pb-20 pt-12">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-blush text-rose-ink">
        <TruckIcon size={26} />
      </span>
      <h1 className="display-font mt-5 text-4xl font-bold tracking-[-0.03em] text-ink sm:text-5xl">Track your order</h1>
      <p className="mt-3 text-sm text-muted">Enter the order number from your confirmation (it starts with PG-) and the sender&apos;s or recipient&apos;s mobile.</p>
      <form onSubmit={submit} className="mt-8 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="block">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Order number</span>
          <input value={id} onChange={(e) => setId(e.target.value)} placeholder="PG-AB12CD34" required className="mt-2 w-full rounded-md border border-line bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-rose-ink" />
        </label>
        <label className="block">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Mobile number</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXX XXXXXX" inputMode="tel" required className="mt-2 w-full rounded-md border border-line bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-rose-ink" />
        </label>
        <button disabled={busy} className="press bg-rose px-6 py-3.5 disabled:opacity-70 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark">Track</button>
      </form>
      {error && <p role="alert" className="animate-drop mt-5 rounded-md bg-blush px-4 py-3 text-sm text-rose-ink">{error}</p>}
      {result && (
        <section key={result.id} className="animate-rise mt-10 rounded-lg border border-line bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="display-font text-2xl font-bold text-ink">{result.id}</h2>
            <p className="text-sm text-muted">
              {formatDate(result.delivery.date, "long")} · {getSlot(result.delivery.slot)?.label}
            </p>
          </div>
          <p className="mt-1 text-xs text-subtle">To {result.recipient.name.split(" ")[0]}, {result.recipient.area}</p>
          <div className="mt-8">
            <OrderTimeline order={result} />
          </div>
          {findOrder(result.id) ? (
            <Link href={`/order?id=${result.id}`} className="link-grow mt-8 inline-block text-xs font-bold uppercase tracking-widest text-rose-ink">View order details →</Link>
          ) : (
            <p className="mt-8 text-xs text-subtle">For the full order details, open it on the device you ordered from, or sign in with the account that placed it.</p>
          )}
        </section>
      )}
      <p className="mt-12 text-sm text-muted">
        {contact.phone && contact.whatsapp ? (
          <>Need help? Call <a href={phoneLink(contact.phone)} className="tap font-bold text-ink underline underline-offset-4 hover:text-rose-ink">{contact.phone}</a> or message us on WhatsApp <a href={whatsappLink(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="tap font-bold text-ink underline underline-offset-4 hover:text-rose-ink">{contact.whatsapp}</a>{contact.hours && `, ${contact.hours}`}.</>
        ) : (
          <>Need help? <Link href="/contact" className="tap font-bold text-ink underline underline-offset-4 hover:text-rose-ink">Contact us</Link>.</>
        )}
      </p>
    </div>
  );
}
