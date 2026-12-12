"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CalendarIcon, HeartIcon, PinIcon, TrashIcon } from "@/components/icons";
import ProductCard from "@/components/product-card";
import { formatPrice } from "@/lib/addons";
import { type OccasionSlug } from "@/lib/catalog";
import { findProduct, useShopData } from "@/lib/shop-data";
import { formatDate, getSlot } from "@/lib/delivery";
import { addToCart, cartOpenStore, orderProgress, orderSteps, ordersStore, remindersStore, toast, wishlistStore } from "@/lib/shop-state";
import { useHydrated } from "@/lib/store";

const reminderOccasion: Record<string, OccasionSlug> = {
  Birthday: "birthday",
  Anniversary: "anniversary",
  "Mother's Day": "mothers-day",
  "Valentine's Day": "love",
  Eid: "just-because",
};

function Section({ id, title, icon, children, count }: { id: string; title: string; icon: React.ReactNode; count?: number; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-32 border-t border-line pt-10">
      <h2 className="flex items-center gap-3 text-2xl font-bold text-ink">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blush text-rose-ink">{icon}</span>
        <span className="display-font">{title}</span>
        {count !== undefined && count > 0 && <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs font-bold text-muted">{count}</span>}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Reminders() {
  const reminders = remindersStore.use();
  const [name, setName] = useState("");
  const [occasion, setOccasion] = useState("Birthday");
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const sorted = [...reminders].sort((a, b) => a.date.slice(5).localeCompare(b.date.slice(5)));

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim().length < 2 || !date) {
            setError("Add a name and a date.");
            return;
          }
          remindersStore.set((current) => [...current, { id: crypto.randomUUID(), name: name.trim(), occasion, date }]);
          toast("Reminder saved", `We'll remind you 3 days before ${name.trim()}'s ${occasion.toLowerCase()}.`);
          setName("");
          setDate("");
          setError("");
        }}
        className="space-y-4 rounded-lg bg-cream p-6"
      >
        <p className="text-sm text-muted">We&apos;ll email you 3 days before, with ideas they&apos;ll love.</p>
        <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Name" placeholder="Who is it for? e.g. Ammu" className="w-full rounded-md border border-line bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-rose-ink" />
        <div className="grid grid-cols-2 gap-3">
          <select value={occasion} onChange={(e) => setOccasion(e.target.value)} aria-label="Occasion" className="rounded-md border border-line bg-surface px-3 py-3 text-sm text-ink outline-none">
            {["Birthday", "Anniversary", "Mother's Day", "Valentine's Day", "Eid", "Other"].map((o) => <option key={o}>{o}</option>)}
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" className="rounded-md border border-line bg-surface px-3 py-3 text-sm text-ink outline-none" />
        </div>
        {error && <p className="text-xs font-semibold text-rose-ink">{error}</p>}
        <button className="press w-full bg-rose py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark">Save reminder</button>
      </form>
      {sorted.length === 0 ? (
        <p className="self-center text-sm text-subtle">No reminders yet. Birthdays and anniversaries you add will appear here.</p>
      ) : (
        <ul className="divide-y divide-line">
          {sorted.map((reminder) => (
            <li key={reminder.id} className="animate-fade flex items-center justify-between gap-4 py-4">
              <div>
                <p className="font-semibold text-ink">{reminder.name}</p>
                <p className="text-xs text-subtle">{reminder.occasion} · {formatDate(reminder.date, "long").split(" ").slice(1).join(" ")}</p>
              </div>
              <div className="flex items-center gap-3">
                <Link href={`/occasions/${reminderOccasion[reminder.occasion] ?? "just-because"}`} className="text-xs font-bold text-rose-ink">Shop</Link>
                <button aria-label={`Delete reminder for ${reminder.name}`} onClick={() => remindersStore.set((current) => current.filter((r) => r.id !== reminder.id))} className="text-subtle hover:text-rose-ink">
                  <TrashIcon size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AccountView() {
  const data = useShopData();
  const hydrated = useHydrated();
  const orders = ordersStore.use();
  const wishlist = wishlistStore.use();
  const addresses = Array.from(new Map(orders.map((o) => [`${o.recipient.name}|${o.recipient.address}`, o.recipient])).values());

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-[1100px] px-5 py-12" aria-busy="true">
        <div className="skeleton h-12 w-72 rounded" />
        <div className="skeleton mt-10 h-48 rounded-lg" />
      </div>
    );
  }

  const reorder = (index: number) => {
    orders[index].lines.forEach(({ slug, sizeId, addons, message, qty }) => addToCart({ slug, sizeId, addons, message }, qty));
    toast("Added to your basket", "Choose a new delivery date at checkout.");
    cartOpenStore.set(true);
  };

  return (
    <div className="mx-auto max-w-[1100px] px-5 pb-20 pt-12 lg:px-8">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">Your Phool Ghor</p>
      <h1 className="display-font mt-2 text-4xl font-bold tracking-[-0.03em] text-ink sm:text-5xl">Welcome back.</h1>
      <p className="mt-3 max-w-[560px] text-sm text-muted">Demo account: everything here is saved in this browser only. Connect your sign-in API to make it real.</p>
      <nav aria-label="Account sections" className="hide-scrollbar mt-8 flex gap-2 overflow-x-auto">
        {[["Orders", "#orders"], ["Wishlist", "#wishlist"], ["Addresses", "#addresses"], ["Reminders", "#reminders"]].map(([label, href]) => (
          <a key={href} href={href} className="shrink-0 rounded-full border border-line px-4 py-2 text-xs font-semibold text-muted hover:border-rose-ink hover:text-rose-ink">{label}</a>
        ))}
      </nav>

      <div className="mt-10 space-y-14">
        <Section id="orders" title="Orders" icon={<CalendarIcon size={18} />} count={orders.length}>
          {orders.length === 0 ? (
            <p className="text-sm text-subtle">No orders yet. <Link href="/shop" className="font-semibold text-rose-ink">Send your first bouquet →</Link></p>
          ) : (
            <ul className="space-y-4">
              {orders.map((order, index) => {
                const first = findProduct(order.lines[0]?.slug, data);
                const status = orderSteps[orderProgress(order)];
                return (
                  <li key={order.id} className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 sm:flex-row sm:items-center">
                    {first && <Image src={first.images[0]} alt="" width={64} height={72} className="h-[72px] w-16 rounded object-cover" />}
                    <div className="flex-1 text-sm">
                      <p className="font-bold text-ink">{order.id} <span className={`ml-2 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${status === "Delivered" ? "bg-sage text-sage-ink" : "bg-blush text-rose-ink"}`}>{status}</span></p>
                      <p className="mt-1 text-xs text-subtle">
                        {order.lines.map((l) => `${l.qty} × ${findProduct(l.slug, data)?.name}`).join(", ")} · to {order.recipient.name}
                      </p>
                      <p className="text-xs text-subtle">{formatDate(order.delivery.date, "long")} · {getSlot(order.delivery.slot, data.delivery)?.label} · {formatPrice(order.total)}</p>
                    </div>
                    <div className="flex gap-3">
                      <Link href={`/order?id=${order.id}`} className="border border-line-strong px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-ink hover:border-rose-ink">Track</Link>
                      <button onClick={() => reorder(index)} className="press bg-rose px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-rose-dark">Reorder</button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section id="wishlist" title="Wishlist" icon={<HeartIcon size={18} />} count={wishlist.length}>
          {wishlist.length === 0 ? (
            <p className="text-sm text-subtle">Tap the heart on any bouquet to save it here.</p>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {wishlist.map((slug) => findProduct(slug, data)).filter((p) => p !== undefined).map((product) => (
                <div key={product.slug} className="animate-fade"><ProductCard product={product} /></div>
              ))}
            </div>
          )}
        </Section>

        <Section id="addresses" title="Saved addresses" icon={<PinIcon size={18} />} count={addresses.length}>
          {addresses.length === 0 ? (
            <p className="text-sm text-subtle">Recipients you send to are saved here for next time.</p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {addresses.map((a) => (
                <li key={`${a.name}${a.address}`} className="rounded-lg border border-line bg-surface p-5 text-sm">
                  <p className="font-bold text-ink">{a.name}</p>
                  <p className="mt-1 text-muted">{a.address}, {a.area}</p>
                  <p className="mt-1 text-xs text-subtle">{a.phone}</p>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section id="reminders" title="Occasion reminders" icon={<CalendarIcon size={18} />}>
          <Reminders />
        </Section>
      </div>
    </div>
  );
}
