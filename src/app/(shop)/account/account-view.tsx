"use client";

import Image from "next/image";
import Link from "next/link";
import { collection, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import { CalendarIcon, GoogleIcon, HeartIcon, PinIcon, TicketIcon, TrashIcon } from "@/components/icons";
import ProductCard from "@/components/product-card";
import { formatPrice } from "@/lib/addons";
import { type OccasionSlug } from "@/lib/catalog";
import { findProduct, useShopData } from "@/lib/shop-data";
import { formatDate, getSlot, normalizeBdPhone } from "@/lib/delivery";
import { saveAddresses, signInWithGoogle, signOut, useAuth, type SavedAddress } from "@/lib/auth";
import { db } from "@/lib/firebase/client";
import { apiFetch } from "@/lib/firebase/fetch";
import { addToCart, cartOpenStore, orderProgress, orderSteps, ordersStore, remindersStore, toast, wishlistStore, type Order } from "@/lib/shop-state";
import { useHydrated } from "@/lib/store";
import { MAX_SAVED_ADDRESSES, orderLineInfo } from "@/lib/order-model";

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
        <p className="text-sm text-muted">Keep birthdays and anniversaries here so you never miss one.</p>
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

type WalletCoupon = { code: string; description: string; kind: "percent" | "amount"; value: number; maxDiscount: number; minSubtotal: number; endDate: string; startDate: string; welcome: boolean; status: string; usedUp: boolean };

/** Orders placed while signed in, newest first, kept live. */
const noOrders: Order[] = [];

function useAccountOrders(uid: string | undefined) {
  const [state, setState] = useState<{ uid: string; orders: Order[] } | null>(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      query(collection(db, "orders"), where("uid", "==", uid), orderBy("placedAt", "desc"), limit(50)),
      (snap) => setState({ uid, orders: snap.docs.map((d) => d.data() as Order) }),
      (error) => console.error("[account] orders", error),
    );
  }, [uid]);
  return uid && state?.uid === uid ? state.orders : noOrders;
}

function useWallet(uid: string | undefined, welcomeCode: string | undefined) {
  const key = uid ? `${uid}|${welcomeCode ?? ""}` : "";
  const [state, setState] = useState<{ key: string; coupons: WalletCoupon[] } | null>(null);
  useEffect(() => {
    if (!key) return;
    void apiFetch("/api/coupons/wallet").then(({ ok, data }) => setState({ key, coupons: ok ? ((data as { coupons: WalletCoupon[] }).coupons ?? []) : [] }));
  }, [key]);
  return key && state?.key === key ? state.coupons : null;
}

function SignInCard() {
  return (
    <div className="mt-8 flex flex-col gap-5 rounded-lg bg-cream p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div>
        <h2 className="display-font text-2xl font-bold text-ink">Sign in to keep everything in one place</h2>
        <ul className="mt-3 space-y-1 text-sm text-muted">
          <li>· Saved addresses for faster checkout</li>
          <li>· Member coupons and a welcome gift</li>
          <li>· Your orders, wishlist and reminders on any device</li>
        </ul>
        <p className="mt-3 text-xs text-subtle">Optional: you can always order as a guest.</p>
      </div>
      <button type="button" onClick={() => void signInWithGoogle()} className="press flex shrink-0 items-center justify-center gap-2.5 rounded-full border border-line bg-paper px-6 py-3.5 text-sm font-bold text-ink hover:border-rose-ink">
        <GoogleIcon size={18} /> Sign in with Google
      </button>
    </div>
  );
}

function Wallet({ coupons }: { coupons: WalletCoupon[] | null }) {
  if (coupons === null) return <div className="skeleton h-24 rounded-lg" />;
  if (coupons.length === 0) return <p className="text-sm text-subtle">No coupons right now. Member offers will show up here.</p>;
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {coupons.map((c) => (
        <li key={c.code} className={`rounded-lg border border-dashed border-sale/60 bg-surface p-5 ${c.usedUp ? "opacity-60" : ""}`}>
          <div className="flex items-start justify-between gap-3">
            <p className="font-mono text-xl font-bold tracking-wider text-ink">{c.code}</p>
            {c.welcome && <span className="rounded-full bg-blush px-2.5 py-0.5 text-[10px] font-bold text-rose-ink">Welcome gift</span>}
          </div>
          <p className="mt-1 text-sm font-semibold text-sale">{c.description}</p>
          <p className="mt-2 text-xs text-subtle">
            {c.minSubtotal > 0 ? `Min. spend ${formatPrice(c.minSubtotal)} · ` : ""}
            {c.status === "scheduled" ? `Starts ${formatDate(c.startDate)}` : c.endDate ? `Valid until ${formatDate(c.endDate)}` : "No expiry"}
          </p>
          {c.usedUp ? (
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-subtle">Used</p>
          ) : (
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(c.code).catch(() => {});
                toast(`${c.code} copied`, "Paste it at checkout, or tap it there.");
              }}
              className="mt-3 text-xs font-bold uppercase tracking-wider text-rose-ink"
            >
              Copy code
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

const blankAddress = { label: "", name: "", phone: "", area: "", address: "", landmark: "" };

function Addresses({ uid, addresses }: { uid: string; addresses: SavedAddress[] }) {
  const data = useShopData();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(blankAddress);
  const [error, setError] = useState("");

  const save = async (next: SavedAddress[], message: string) => {
    try {
      await saveAddresses(uid, next);
      toast(message);
      return true;
    } catch {
      toast("Couldn't save", "Please try again.");
      return false;
    }
  };

  const add = async (event: React.FormEvent) => {
    event.preventDefault();
    const phone = normalizeBdPhone(draft.phone);
    if (draft.name.trim().length < 2 || !phone || !draft.area || draft.address.trim().length < 8) {
      setError("Add a name, a Bangladeshi mobile number, the area and the full address.");
      return;
    }
    if (addresses.length >= MAX_SAVED_ADDRESSES) {
      setError(`You can save up to ${MAX_SAVED_ADDRESSES} addresses.`);
      return;
    }
    const entry: SavedAddress = { id: crypto.randomUUID(), label: draft.label.trim() || draft.name.trim(), name: draft.name.trim(), phone, area: draft.area, address: draft.address.trim(), landmark: draft.landmark.trim() };
    if (await save([...addresses, entry], "Address saved")) {
      setDraft(blankAddress);
      setAdding(false);
      setError("");
    }
  };

  const field = "w-full rounded-md border border-line bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-rose-ink";
  return (
    <div className="space-y-5">
      {addresses.length === 0 && !adding && <p className="text-sm text-subtle">No saved addresses yet. Tick “Save this address” at checkout, or add one here.</p>}
      {addresses.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3 rounded-lg border border-line bg-surface p-5 text-sm">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-rose-ink">{a.label}</p>
                <p className="mt-1 font-bold text-ink">{a.name}</p>
                <p className="mt-1 text-muted">{a.address}, {a.area}{a.landmark && ` (${a.landmark})`}</p>
                <p className="mt-1 text-xs text-subtle">{a.phone}</p>
              </div>
              <button aria-label={`Delete ${a.label}`} onClick={() => void save(addresses.filter((x) => x.id !== a.id), "Address removed")} className="text-subtle hover:text-rose-ink">
                <TrashIcon size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {adding ? (
        <form onSubmit={add} className="grid gap-3 rounded-lg bg-cream p-5 sm:grid-cols-2">
          <input value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} maxLength={40} placeholder="Label, e.g. Ammu's home" aria-label="Label" className={field} />
          <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Recipient's name" aria-label="Recipient's name" className={field} />
          <input value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} inputMode="tel" placeholder="01XXX XXXXXX" aria-label="Mobile" className={field} />
          <select value={draft.area} onChange={(e) => setDraft({ ...draft, area: e.target.value })} aria-label="Area" className={field}>
            <option value="">Choose an area</option>
            {data.delivery.zones.map((z) => (
              <optgroup key={z.id} label={z.label}>
                {z.areas.map((area) => <option key={area} value={area}>{area}</option>)}
              </optgroup>
            ))}
          </select>
          <input value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} placeholder="House, road, block/sector, flat" aria-label="Address" className={`${field} sm:col-span-2`} />
          <input value={draft.landmark} onChange={(e) => setDraft({ ...draft, landmark: e.target.value })} placeholder="Landmark (optional)" aria-label="Landmark" className={`${field} sm:col-span-2`} />
          {error && <p className="text-xs font-semibold text-rose-ink sm:col-span-2">{error}</p>}
          <div className="flex gap-3 sm:col-span-2">
            <button className="press bg-rose px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark">Save address</button>
            <button type="button" onClick={() => setAdding(false)} className="px-4 text-xs font-bold uppercase tracking-[0.14em] text-muted">Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="text-xs font-bold uppercase tracking-wider text-rose-ink">+ Add an address</button>
      )}
    </div>
  );
}

export default function AccountView() {
  const data = useShopData();
  const hydrated = useHydrated();
  const { user, profile } = useAuth();
  const localOrders = ordersStore.use();
  const accountOrders = useAccountOrders(profile ? user?.uid : undefined);
  const wallet = useWallet(profile ? user?.uid : undefined, profile?.welcomeCode);
  const wishlist = wishlistStore.use();
  // Account orders plus any placed as a guest in this browser, newest first.
  const orders = [...accountOrders, ...localOrders.filter((o) => !accountOrders.some((a) => a.id === o.id))].sort((a, b) => b.placedAt.localeCompare(a.placedAt));

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-[1100px] px-5 py-12" aria-busy="true">
        <div className="skeleton h-12 w-72 rounded" />
        <div className="skeleton mt-10 h-48 rounded-lg" />
      </div>
    );
  }

  const reorder = (index: number) => {
    // Products deleted since the order was placed can't be bought again.
    const lines = orders[index].lines.filter((line) => findProduct(line.slug, data));
    if (lines.length === 0) {
      toast("These flowers are no longer sold", "Have a look at what's in the shop now.");
      return;
    }
    lines.forEach(({ slug, sizeId, addons, message, qty }) => addToCart({ slug, sizeId, addons, message }, qty));
    toast("Added to your basket", lines.length < orders[index].lines.length ? "Some items are no longer sold and were left out." : "Choose a new delivery date at checkout.");
    cartOpenStore.set(true);
  };

  return (
    <div className="mx-auto max-w-[1100px] px-5 pb-20 pt-12 lg:px-8">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">Your Phool Ghor</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display-font mt-2 text-4xl font-bold tracking-[-0.03em] text-ink sm:text-5xl">{profile ? `Hi, ${profile.name.split(" ")[0] || "there"}.` : "Welcome."}</h1>
        {user && (
          <p className="flex items-center gap-3 text-xs text-subtle">
            {user.email}
            <button type="button" onClick={() => void signOut().then(() => toast("Signed out"))} className="font-bold uppercase tracking-wider text-rose-ink">Sign out</button>
          </p>
        )}
      </div>
      {user === null && <SignInCard />}
      {user === null && <p className="mt-4 max-w-[560px] text-sm text-muted">Without signing in, orders, wishlist and reminders are kept in this browser only.</p>}
      <nav aria-label="Account sections" className="hide-scrollbar mt-8 flex gap-2 overflow-x-auto">
        {[["Orders", "#orders"], ...(profile ? [["My coupons", "#coupons"]] : []), ["Wishlist", "#wishlist"], ["Addresses", "#addresses"], ["Reminders", "#reminders"]].map(([label, href]) => (
          <a key={href} href={href} className="shrink-0 rounded-full border border-line px-4 py-2 text-xs font-semibold text-muted hover:border-rose-ink hover:text-rose-ink">{label}</a>
        ))}
      </nav>

      <div className="mt-10 space-y-14">
        <Section id="orders" title="Orders" icon={<CalendarIcon size={18} />} count={orders.length}>
          {orders.length === 0 ? (
            <p className="text-sm text-subtle">No orders yet. <Link href="/shop" className="tap font-semibold text-rose-ink">Send your first bouquet →</Link></p>
          ) : (
            <ul className="space-y-4">
              {orders.map((order, index) => {
                const first = order.lines[0] ? orderLineInfo(order.lines[0], data) : undefined;
                const status = orderSteps[orderProgress(order)];
                return (
                  <li key={order.id} className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 sm:flex-row sm:items-center">
                    {first?.image && <Image src={first.image} alt="" width={64} height={72} className="h-[72px] w-16 rounded object-cover" />}
                    <div className="flex-1 text-sm">
                      <p className="font-bold text-ink">{order.id} <span className={`ml-2 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${status === "Delivered" ? "bg-sage text-sage-ink" : "bg-blush text-rose-ink"}`}>{status}</span></p>
                      <p className="mt-1 text-xs text-subtle">
                        {order.lines.map((l) => `${l.qty} × ${orderLineInfo(l, data).name}`).join(", ")} · to {order.recipient.name}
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

        {profile && (
          <Section id="coupons" title="My coupons" icon={<TicketIcon size={18} />} count={wallet?.filter((c) => !c.usedUp).length}>
            <Wallet coupons={wallet} />
          </Section>
        )}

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

        <Section id="addresses" title="Saved addresses" icon={<PinIcon size={18} />} count={profile?.addresses.length}>
          {user && profile ? (
            <Addresses uid={user.uid} addresses={profile.addresses} />
          ) : (
            <p className="text-sm text-subtle">
              <button type="button" onClick={() => void signInWithGoogle()} className="tap font-semibold text-rose-ink">Sign in</button> to save addresses for faster checkout.
            </p>
          )}
        </Section>

        <Section id="reminders" title="Occasion reminders" icon={<CalendarIcon size={18} />}>
          <Reminders />
        </Section>
      </div>
    </div>
  );
}
