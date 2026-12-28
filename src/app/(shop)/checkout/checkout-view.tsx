"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import DeliveryPicker from "@/components/delivery-picker";
import Turnstile, { turnstileSiteKey } from "@/components/turnstile";
import { BagIcon, GoogleIcon, TicketIcon } from "@/components/icons";
import { formatPrice } from "@/lib/addons";
import { deliveryFee, formatDate, getSlot, normalizeBdPhone, relativeDayLabel, zoneForArea } from "@/lib/delivery";
import { signInWithGoogle, useAuth, type SavedAddress } from "@/lib/auth";
import { apiFetch } from "@/lib/firebase/fetch";
import { findAddon, findProduct, sizeFor, useShopData } from "@/lib/shop-data";
import { lineDetail } from "@/lib/order-model";
import { formatWalletNumber, isWallet, walletAccount, walletAction, walletKindLabel, walletLabel, type WalletMethod } from "@/lib/shop-model";
import {
  cartAllSameDay,
  cartStore,
  cartSavings,
  cartSubtotal,
  deliveryStore,
  lineProblem,
  linePrice,
  rememberOrder,
  type CartLine,
  type Order,
  type Recipient,
} from "@/lib/shop-state";
import { useHydrated } from "@/lib/store";

const steps = ["Delivery details", "Pay & confirm"] as const;

const paymentMethods = [
  { id: "bkash", label: "bKash", note: "Pay with your bKash account. You'll approve it in the bKash app." },
  { id: "nagad", label: "Nagad", note: "Pay with your Nagad account. You'll approve it in the Nagad app." },
  { id: "card", label: "Visa / Mastercard / Amex", note: "Bangladeshi and international cards. Ideal if you're sending from abroad." },
  { id: "cod", label: "Cash on delivery", note: "Pay our rider in cash on delivery. Dhaka city only, so please let the recipient know the amount." },
] as const;

type Sender = Order["sender"];
type Errors = Record<string, string>;

function Field({ label, error, children, hint, className = "" }: { label: string; error?: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="text-xs font-semibold text-muted">{label}</span>
      {children}
      {error ? <span data-field-error className="animate-drop mt-1.5 block text-xs font-semibold text-rose-ink">{error}</span> : hint ? <span className="mt-1.5 block text-[11px] text-subtle">{hint}</span> : null}
    </label>
  );
}

const inputClass = (error?: string) =>
  `mt-1.5 w-full rounded-md border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-rose-ink ${error ? "border-rose-ink" : "border-line"}`;

type AppliedCoupon = { code: string; discount: number; description: string };

function AddressPicker({ addresses, onPick }: { addresses: SavedAddress[]; onPick: (address: SavedAddress) => void }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Saved addresses</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {addresses.map((address) => (
          <button key={address.id} type="button" onClick={() => onPick(address)} className="press rounded-md border border-line bg-surface px-3.5 py-2 text-left text-xs hover:border-rose-ink">
            <span className="block font-bold text-ink">{address.label}</span>
            <span className="block text-subtle">{address.name} · {address.area}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** How long to wait for the shop to answer when placing an order. */
const ORDER_TIMEOUT_MS = 30_000;

function CouponBox({ lines, applied, onApply, signedIn }: { lines: CartLine[]; applied: AppliedCoupon | null; onApply: (coupon: AppliedCoupon | null) => void; signedIn: boolean }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  type WalletItem = { code: string; description: string; usedUp: boolean; status: string };
  const [loaded, setLoaded] = useState<WalletItem[]>([]);
  const wallet = signedIn ? loaded : [];

  useEffect(() => {
    if (!signedIn) return;
    void apiFetch("/api/coupons/wallet").then(({ ok, data }) => ok && setLoaded((data as { coupons: WalletItem[] }).coupons ?? []));
  }, [signedIn]);

  const apply = async (value: string) => {
    if (!value.trim()) return setError("Enter a code.");
    setBusy(true);
    setError("");
    const { data } = await apiFetch("/api/coupons/validate", { method: "POST", json: { code: value, lines } }).catch(() => ({ data: { error: "We couldn't check that code. Check your internet and try again." } }));
    setBusy(false);
    const result = data as { ok?: boolean; error?: string; code?: string; discount?: number; description?: string };
    if (result.ok && result.code) {
      onApply({ code: result.code, discount: result.discount ?? 0, description: result.description ?? "" });
      setCode("");
    } else setError(result.error ?? "That code isn't valid.");
  };

  if (applied) {
    return (
      <div className="mt-5 flex items-center justify-between gap-3 rounded-md border border-dashed border-sale/60 bg-surface px-4 py-3">
        <span className="min-w-0 text-xs">
          <span className="flex items-center gap-1.5 font-mono text-sm font-bold text-ink"><TicketIcon size={15} className="text-sale" />{applied.code}</span>
          {applied.description && <span className="block text-subtle">{applied.description}</span>}
        </span>
        <button type="button" onClick={() => onApply(null)} className="tap text-xs font-semibold text-muted hover:text-rose-ink">Remove</button>
      </div>
    );
  }

  const usable = wallet.filter((c) => c.status === "live" && !c.usedUp);
  return (
    <div className="mt-5">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void apply(code);
        }}
        className="flex gap-2"
      >
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Coupon code" aria-label="Coupon code" className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2.5 font-mono text-sm uppercase text-ink outline-none focus:border-rose-ink" />
        <button disabled={busy} className="press rounded-md bg-ink px-4 text-xs font-bold uppercase tracking-wider text-paper disabled:opacity-60">{busy ? "…" : "Apply"}</button>
      </form>
      {error && (
        <p className="mt-2 text-xs font-semibold text-rose-ink">
          {error}
          {!signedIn && error.includes("Sign in") && (
            <button type="button" onClick={() => void signInWithGoogle()} className="ml-1 underline">Sign in</button>
          )}
        </p>
      )}
      {usable.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {usable.map((c) => (
            <button key={c.code} type="button" onClick={() => void apply(c.code)} title={c.description} className="press rounded-full border border-dashed border-sale/60 bg-surface px-3 py-1 font-mono text-[11px] font-bold text-sale hover:bg-blush-soft">
              {c.code}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CheckoutView({ onlinePayments }: { onlinePayments: boolean }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const lines = cartStore.use();
  const delivery = deliveryStore.use();
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [shownErrors, setErrors] = useState<Errors>({});
  const [recipient, setRecipient] = useState<Recipient>({ name: "", phone: "", area: "", address: "", landmark: "" });
  const [sender, setSender] = useState<Sender>({ name: "", phone: "", email: "", anonymous: false });
  const [paymentChoice, setPayment] = useState<Order["payment"]>("bkash");
  const [walletFrom, setWalletFrom] = useState("");
  const [trxId, setTrxId] = useState("");
  const [copied, setCopied] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState("");
  const attempt = useRef<{ content: string; key: string } | null>(null);
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [saveAddress, setSaveAddress] = useState(false);
  const [pickingTime, setPickingTime] = useState(false);
  // "For me": the customer is also the recipient, so only one name and mobile are asked for.
  const [forSomeoneElse, setForSomeoneElse] = useState(false);
  const [addressLabel, setAddressLabel] = useState("");
  const topRef = useRef<HTMLDivElement>(null);
  const { user, profile } = useAuth();
  const signedIn = Boolean(user && profile);

  // Signed in: fill the sender from the account once.
  const [prefilled, setPrefilled] = useState(false);
  if (profile && !prefilled) {
    setPrefilled(true);
    setSender((current) => ({
      ...current,
      name: current.name || profile.name,
      email: current.email || profile.email,
      phone: current.phone || profile.phone,
    }));
  }

  // The basket or the account changed: check the coupon again.
  const couponCode = coupon?.code;
  const linesKey = JSON.stringify(lines.map((l) => [l.slug, l.sizeId, l.addons, l.qty]));
  useEffect(() => {
    if (!couponCode) return;
    let cancelled = false;
    void apiFetch("/api/coupons/validate", { method: "POST", json: { code: couponCode, lines } }).then(({ data }) => {
      if (cancelled) return;
      const result = data as { ok?: boolean; discount?: number; description?: string; error?: string };
      if (result.ok) setCoupon((current) => (current ? { ...current, discount: result.discount ?? 0 } : current));
      else setCoupon(null);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [couponCode, linesKey, user?.uid]);

  const data = useShopData();
  const cfg = data.delivery;
  // Card needs the payment gateway. bKash / Nagad go through the gateway when it's connected;
  // until then the customer sends money to the shop's own number and types the TrxID.
  const methods = paymentMethods
    .filter((method) => data.payments[method.id] && (method.id === "cod" || onlinePayments || walletAccount(method.id, data)))
    .map((method) => {
      const account = onlinePayments ? null : walletAccount(method.id, data);
      return account ? { ...method, note: `${walletAction[account.kind]} to our ${method.label} number, then enter the transaction ID.` } : method;
    });
  const walletNames = methods.filter((method) => isWallet(method.id)).map((method) => method.label);
  const payment = methods.some((method) => method.id === paymentChoice) ? paymentChoice : (methods[0]?.id ?? paymentChoice);
  const wallet = onlinePayments ? null : walletAccount(payment, data);
  const walletName = wallet ? walletLabel[payment as WalletMethod] : "";
  const subtotal = cartSubtotal(lines, data);
  const savings = cartSavings(lines, data);
  const deliverTo: Recipient = forSomeoneElse ? recipient : { ...recipient, name: sender.name, phone: sender.phone };
  const from: Sender = { ...sender, anonymous: forSomeoneElse && sender.anonymous };
  const zone = zoneForArea(recipient.area, cfg);
  const fee = deliveryFee(zone, subtotal, cfg);
  const surcharge = getSlot(delivery.slot ?? undefined, cfg)?.surcharge ?? 0;
  const discount = coupon?.discount ?? 0;
  const total = Math.max(0, subtotal + fee + surcharge - discount);
  const allSameDay = cartAllSameDay(lines, data);
  const problemCount = lines.filter((line) => lineProblem(line, data)).length;

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-[1100px] px-5 py-12" aria-busy="true">
        <div className="skeleton h-10 w-72 rounded" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="skeleton h-96 rounded-lg" />
          <div className="skeleton h-72 rounded-lg" />
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-[600px] px-5 py-24 text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-blush text-rose-ink">
          <BagIcon size={34} />
        </span>
        <h1 className="display-font mt-6 text-4xl font-bold text-ink">Nothing to check out yet</h1>
        <p className="mt-3 text-sm text-muted">Add a bouquet to your basket and come back here.</p>
        <Link href="/shop" className="press mt-8 inline-block bg-rose px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-white">Shop flowers</Link>
      </div>
    );
  }

  const validate = (index: number): Errors => {
    const e: Errors = {};
    if (index === 0) {
      if (problemCount > 0) e.items = "Some items in your basket are no longer available.";
      if (!delivery.date || !delivery.slot) e.delivery = "Choose a delivery date and time slot.";
      if (forSomeoneElse && recipient.name.trim().length < 2) e.rName = "Enter their name.";
      if (forSomeoneElse && !normalizeBdPhone(recipient.phone)) e.rPhone = "Enter a valid mobile, e.g. 01712 345678.";
      if (!recipient.area) e.area = "Choose the delivery area.";
      if (recipient.address.trim().length < 8) e.address = "Enter the full address: house, road, block.";
      if (zone?.id === "outer" && delivery.slot === "midnight") e.delivery = "Midnight delivery is available in Dhaka city only.";
      if (sender.name.trim().length < 2) e.sName = "Enter your name.";
      // Our rider calls the recipient, so a "for me" order needs a Bangladeshi number; a gift sender may be abroad.
      if (!forSomeoneElse && !normalizeBdPhone(sender.phone)) e.sPhone = "Enter a valid mobile, e.g. 01712 345678.";
      else if (forSomeoneElse && !normalizeBdPhone(sender.phone) && !/^\+\d{8,15}$/.test(sender.phone.replace(/[\s-]/g, ""))) e.sPhone = "Enter a mobile number (BD, or +country code if abroad).";
      if (sender.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(sender.email.trim())) e.email = "Check your email address.";
    }
    if (index === 1) {
      if (methods.length === 0) e.payment = "Online ordering is paused. Please call us to order.";
      else if (payment === "cod" && zone && !zone.cod && methods.every((method) => method.id === "cod")) e.payment = `Cash on delivery isn't available in ${zone.label}, and online payment isn't set up yet. Please call us to order.`;
      else if (payment === "cod" && zone && !zone.cod) e.payment = `Cash on delivery isn't available in ${zone.label}. Please choose another way to pay.`;
      if (wallet) {
        if (!normalizeBdPhone(walletFrom)) e.walletFrom = `Enter the ${walletName} number you sent from, e.g. 01712 345678.`;
        if (!/^[A-Z0-9]{6,20}$/.test(trxId.replace(/[\s-]/g, "").toUpperCase())) e.trxId = `Enter the TrxID from your ${walletName} message, e.g. BHK4R7XYZ1.`;
      }
    }
    return e;
  };

  // A shown problem disappears as soon as the customer fixes that field.
  const stillWrong = Object.keys(shownErrors).length ? validate(step) : {};
  const errors: Errors = Object.fromEntries(Object.entries(shownErrors).filter(([key]) => key in stillWrong));

  // Show the problems on their step and scroll to the first one (the first step is a long form).
  const showErrors = (e: Errors, index: number) => {
    if (e.delivery) setPickingTime(true);
    setErrors(e);
    setStep(index);
    window.setTimeout(() => {
      const first = document.querySelector("[data-field-error]");
      first?.closest("label, section")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  };

  const go = (next: number) => {
    if (next > step) {
      for (let i = step; i < next; i++) {
        const e = validate(i);
        if (Object.keys(e).length) {
          showErrors(e, i);
          return;
        }
      }
    }
    setErrors({});
    setDirection(next > step ? 1 : -1);
    setStep(next);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const placeOrder = () => {
    for (let i = 0; i < steps.length; i++) {
      const e = validate(i);
      if (Object.keys(e).length) {
        showErrors(e, i);
        return;
      }
    }
    if (turnstileSiteKey && !turnstileToken) {
      setPlaceError("Please wait a moment for the \"I'm not a robot\" check, then try again.");
      return;
    }
    setPlacing(true);
    setPlaceError("");
    const details = {
      lines,
      delivery: { date: delivery.date, slot: delivery.slot },
      sender: from,
      recipient: deliverTo,
      payment,
      wallet: wallet ? { from: walletFrom, trxId } : null,
      couponCode: coupon?.code,
      saveAddress: signedIn && saveAddress ? { label: addressLabel.trim() || deliverTo.name.trim() } : null,
    };
    // The same order sent again keeps its key, so the server never saves it twice.
    const content = JSON.stringify(details);
    if (attempt.current?.content !== content) attempt.current = { content, key: crypto.randomUUID() };
    const failed = (message: string) => {
      setPlacing(false);
      setPlaceError(message);
      // A token is good for one check only.
      setTurnstileToken("");
      setTurnstileReset((n) => n + 1);
    };
    // Weak mobile data can leave a request hanging: stop waiting after a while.
    const abort = new AbortController();
    const timer = window.setTimeout(() => abort.abort(), ORDER_TIMEOUT_MS);
    const request = apiFetch("/api/orders", {
      method: "POST",
      json: { ...details, requestKey: attempt.current.key, turnstileToken: turnstileToken || undefined },
      signal: abort.signal,
    }).finally(() => window.clearTimeout(timer));
    void request.then(({ ok, data }) => {
      const result = data as { order?: Order; paymentUrl?: string | null; error?: string };
      if (!ok || !result.order) {
        failed(result.error ?? "We couldn't place your order. Please try again.");
        return;
      }
      rememberOrder(result.order);
      cartStore.set([]);
      deliveryStore.set({ date: null, slot: null });
      // Online payment: off to the gateway; it sends the customer back to the order page.
      if (result.paymentUrl) window.location.assign(result.paymentUrl);
      else router.push(`/order?id=${result.order.id}`);
    }, () => {
      // No answer: the order may or may not have reached the shop.
      const { phone, whatsapp } = data.content.contact;
      const reach = phone || whatsapp;
      failed(`The connection dropped before we could confirm your order. Check your internet and tap Place order again: we'll only place it once.${reach ? ` Still stuck? Call ${reach}.` : ""}`);
    });
  };

  const slot = getSlot(delivery.slot ?? undefined, cfg);

  return (
    <div ref={topRef} className="mx-auto max-w-[1100px] scroll-mt-32 px-5 pb-16 pt-8 lg:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h1 className="display-font text-3xl font-bold tracking-[-0.02em] text-ink">Checkout</h1>
        <p className="text-xs font-semibold text-subtle" aria-label="Checkout steps">
          {steps.map((label, index) => (
            <span key={label} aria-current={index === step ? "step" : undefined} className={index === step ? "text-rose-ink" : ""}>
              {index > 0 && <span className="mx-2 text-line-strong">→</span>}
              {index < step ? (
                <button type="button" onClick={() => go(index)} className="underline-offset-4 hover:underline">{index + 1}. {label}</button>
              ) : (
                `${index + 1}. ${label}`
              )}
            </span>
          ))}
        </p>
      </div>

      {problemCount > 0 && (
        <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-ink/30 bg-blush-soft px-4 py-3 text-sm text-ink">
          <span>
            {problemCount === 1 ? "One item" : `${problemCount} items`} in your basket can&apos;t be ordered right now. Remove {problemCount === 1 ? "it" : "them"} to continue.
          </span>
          <Link href="/cart" className="text-xs font-bold uppercase tracking-wider text-rose-ink">Edit basket →</Link>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px] [&>*]:min-w-0">
        <div className="-mx-1 overflow-x-clip px-1">
          <div key={step} style={{ animation: `${direction === 1 ? "step-in-right" : "step-in-left"} 360ms cubic-bezier(0.2,0.8,0.2,1) both` }}>
            {step === 0 && (
              <div className="space-y-7">
                {user === null && (
                  <p className="text-xs text-subtle">
                    Ordered before?{" "}
                    <button type="button" onClick={() => void signInWithGoogle()} className="tap inline-flex items-center gap-1 font-semibold text-ink underline underline-offset-4 hover:text-rose-ink">
                      <GoogleIcon size={13} /> Sign in
                    </button>{" "}
                    to use saved addresses. Optional.
                  </p>
                )}

                <section>
                  <h2 className="text-sm font-bold text-ink">Delivery time</h2>
                  {delivery.date && delivery.slot && !pickingTime ? (
                    <div className="mt-2 flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-2.5 text-sm">
                      <span className="text-ink">
                        <span className="font-semibold">{relativeDayLabel(delivery.date)}, {formatDate(delivery.date)}</span>
                        <span className="text-muted"> · {slot?.label.replace("Midnight surprise · ", "Midnight · ")}</span>
                      </span>
                      <button type="button" onClick={() => setPickingTime(true)} className="tap shrink-0 text-xs font-semibold text-rose-ink underline-offset-4 hover:underline">Change</button>
                    </div>
                  ) : (
                    <div className="mt-2">
                      <DeliveryPicker allSameDay={allSameDay} error={errors.delivery} />
                    </div>
                  )}
                  {pickingTime && errors.delivery === undefined && delivery.date && delivery.slot && (
                    <button type="button" onClick={() => setPickingTime(false)} className="mt-2 text-xs font-semibold text-rose-ink">Done</button>
                  )}
                  {!pickingTime && delivery.date && delivery.slot && errors.delivery && <p data-field-error className="mt-2 text-xs font-semibold text-rose-ink">{errors.delivery}</p>}
                </section>

                <section className="space-y-4">
                  <h2 className="text-sm font-bold text-ink">Your details</h2>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4">
                    <Field label="Your name" error={errors.sName}>
                      <input className={inputClass(errors.sName)} value={sender.name} onChange={(e) => setSender({ ...sender, name: e.target.value })} autoComplete="name" />
                    </Field>
                    <Field label="Your mobile" error={errors.sPhone}>
                      <input className={inputClass(errors.sPhone)} value={sender.phone} onChange={(e) => setSender({ ...sender, phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="01XXX XXXXXX" />
                    </Field>
                  </div>
                  <Field label="Email (optional)" error={errors.email}>
                    <input type="email" className={inputClass(errors.email)} value={sender.email} onChange={(e) => setSender({ ...sender, email: e.target.value })} autoComplete="email" placeholder="For the receipt and delivery photo" />
                  </Field>
                </section>

                <section className="space-y-4">
                  <h2 className="text-sm font-bold text-ink">Who is it for?</h2>
                  <div role="radiogroup" aria-label="Who is it for" className="grid grid-cols-2 gap-2">
                    {[
                      { value: false, label: "For me", note: "Deliver to me" },
                      { value: true, label: "Someone else", note: "Send it as a gift" },
                    ].map((option) => {
                      const active = forSomeoneElse === option.value;
                      return (
                        <button
                          key={option.label}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setForSomeoneElse(option.value)}
                          className={`press rounded-md border px-4 py-2.5 text-left transition ${active ? "border-rose bg-blush-soft shadow-[0_0_0_1px_var(--rose)]" : "border-line bg-surface hover:border-rose-ink"}`}
                        >
                          <span className="block text-sm font-bold text-ink">{option.label}</span>
                          <span className="block text-xs text-subtle">{option.note}</span>
                        </button>
                      );
                    })}
                  </div>
                  {forSomeoneElse && (
                    <div className="animate-drop space-y-4">
                      <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4">
                        <Field label="Recipient's name" error={errors.rName}>
                          <input className={inputClass(errors.rName)} value={recipient.name} onChange={(e) => setRecipient({ ...recipient, name: e.target.value })} autoComplete="off" />
                        </Field>
                        <Field label="Recipient's mobile" error={errors.rPhone}>
                          <input className={inputClass(errors.rPhone)} value={recipient.phone} onChange={(e) => setRecipient({ ...recipient, phone: e.target.value })} inputMode="tel" autoComplete="off" placeholder="01XXX XXXXXX" />
                        </Field>
                      </div>
                      <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                        <input type="checkbox" checked={sender.anonymous} onChange={(e) => setSender({ ...sender, anonymous: e.target.checked })} className="h-4 w-4 accent-[var(--rose)]" />
                        Send anonymously <span className="text-xs text-subtle">(we won&apos;t say who sent it)</span>
                      </label>
                    </div>
                  )}
                </section>

                <section className="space-y-4">
                  <h2 className="text-sm font-bold text-ink">{forSomeoneElse ? "Their address" : "Delivery address"}</h2>
                  {profile && profile.addresses.length > 0 && (
                    <AddressPicker
                      addresses={profile.addresses}
                      onPick={({ name, phone, area, address, landmark }) => {
                        const other = Boolean(name && name.trim() !== sender.name.trim());
                        setForSomeoneElse(other);
                        setRecipient({ name: other ? name : "", phone: other ? phone : "", area, address: landmark ? `${address} (${landmark})` : address, landmark: "" });
                      }}
                    />
                  )}
                  <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4">
                    <Field label="Area" error={errors.area} className="col-span-2 sm:col-span-1">
                      <select className={inputClass(errors.area)} value={recipient.area} onChange={(e) => setRecipient({ ...recipient, area: e.target.value })}>
                        <option value="">Choose an area</option>
                        {cfg.zones.map((z) => (
                          <optgroup key={z.id} label={`${z.label} · ${formatPrice(z.fee)}`}>
                            {z.areas.map((area) => (
                              <option key={area} value={area}>{area}</option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </Field>
                    <Field label="Address" error={errors.address} className="col-span-2 sm:col-span-1">
                      <input className={inputClass(errors.address)} value={recipient.address} onChange={(e) => setRecipient({ ...recipient, address: e.target.value })} placeholder="House, road, block, landmark" />
                    </Field>
                  </div>
                  {signedIn && (
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                        <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="h-4 w-4 accent-[var(--rose)]" />
                        Save this address
                      </label>
                      {saveAddress && (
                        <input value={addressLabel} onChange={(e) => setAddressLabel(e.target.value)} maxLength={40} placeholder="Label, e.g. Ammu's home" aria-label="Address label" className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-rose-ink" />
                      )}
                    </div>
                  )}
                </section>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-6">
              <section>
                <h2 className="text-sm font-bold text-ink">Payment</h2>
                {walletNames.length > 0 && <p className="mt-1 text-xs leading-5 text-subtle">We accept mobile financial services (MFS): {walletNames.join(", ")}.</p>}
                <div role="radiogroup" aria-label="Payment method" className="mt-2 space-y-2">
                  {methods.map((method) => {
                    const active = payment === method.id;
                    const disabled = method.id === "cod" && zone && !zone.cod;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={!!disabled}
                        onClick={() => setPayment(method.id)}
                        className={`press flex w-full items-start gap-3 rounded-md border px-4 py-3 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${active ? "border-rose bg-blush-soft shadow-[0_0_0_1px_var(--rose)]" : "border-line bg-surface hover:border-rose-ink"}`}
                      >
                        <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${active ? "border-rose" : "border-line-strong"}`}>
                          {active && <span className="animate-pop h-2.5 w-2.5 rounded-full bg-rose" />}
                        </span>
                        <span>
                          <span className="block font-bold text-ink">{method.label}</span>
                          <span className="mt-0.5 block text-xs leading-5 text-subtle">{disabled ? "Not available for Greater Dhaka addresses." : method.note}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {errors.payment && <p className="mt-3 text-xs font-semibold text-rose-ink">{errors.payment}</p>}
                {wallet && (
                  <div className="animate-drop mt-3 rounded-md border border-line bg-surface p-4">
                    <ol className="space-y-2 text-sm leading-6 text-muted">
                      <li><span className="font-semibold text-ink">1.</span> Open {walletName} and choose <span className="font-semibold text-ink">{walletAction[wallet.kind]}</span>.</li>
                      <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span><span className="font-semibold text-ink">2.</span> Send <span className="font-bold text-ink">{formatPrice(total)}</span> to</span>
                        <span className="rounded bg-blush-soft px-2 py-0.5 font-mono text-base font-bold tracking-wide text-ink">{formatWalletNumber(wallet.number)}</span>
                        <span className="text-xs text-subtle">({walletName} {walletKindLabel[wallet.kind]})</span>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(wallet.number).then(() => {
                              setCopied(true);
                              window.setTimeout(() => setCopied(false), 1800);
                            });
                          }}
                          className="tap text-xs font-semibold text-rose-ink underline-offset-4 hover:underline"
                        >
                          {copied ? "Copied" : "Copy number"}
                        </button>
                      </li>
                      <li><span className="font-semibold text-ink">3.</span> Enter the number you paid from and the TrxID from your {walletName} message.</li>
                    </ol>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Field label={`Your ${walletName} number`} error={errors.walletFrom}>
                        <input value={walletFrom} onChange={(e) => setWalletFrom(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="01712 345678" maxLength={20} className={inputClass(errors.walletFrom)} />
                      </Field>
                      <Field label="Transaction ID (TrxID)" error={errors.trxId}>
                        <input value={trxId} onChange={(e) => setTrxId(e.target.value.toUpperCase())} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="e.g. BHK4R7XYZ1" maxLength={30} className={`${inputClass(errors.trxId)} font-mono uppercase`} />
                      </Field>
                    </div>
                    <p className="mt-3 text-[11px] leading-5 text-subtle">We check every payment by hand and start arranging your flowers once it&apos;s confirmed.</p>
                  </div>
                )}
              </section>
              <section className="rounded-md border border-line bg-surface px-4 py-3">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-rose-ink">Delivering to</p>
                  <button type="button" onClick={() => go(0)} className="tap text-xs font-semibold text-muted underline-offset-4 hover:text-rose-ink hover:underline">Edit</button>
                </div>
                <div className="mt-2 text-sm leading-6 text-muted">
                  <p className="font-semibold text-ink">{forSomeoneElse ? deliverTo.name : `${deliverTo.name} (you)`} · {deliverTo.phone}</p>
                  <p>{deliverTo.address}, {deliverTo.area}</p>
                  <p className="mt-1">{delivery.date && `${relativeDayLabel(delivery.date)} · ${formatDate(delivery.date, "long")}`}{slot && ` · ${slot.label}`}</p>
                  {forSomeoneElse && <p className="mt-1 text-subtle">From {from.name}{from.anonymous && " (sent anonymously)"} · {from.phone}</p>}
                </div>
              </section>
              <Turnstile onToken={setTurnstileToken} resetKey={turnstileReset} />
              {placeError && <p role="alert" className="rounded-md bg-blush px-4 py-3 text-sm text-rose-ink">{placeError}</p>}
              </div>
            )}

          </div>

          {step === steps.length - 1 && (
            <p className="mt-6 text-xs leading-5 text-subtle">
              By placing your order you accept that flowers are seasonal and may be swapped for stems of equal or higher value, and our <Link href="/delivery" className="text-rose-ink underline">delivery policy</Link>.
            </p>
          )}
          <div className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-5">
            {step > 0 ? (
              <button type="button" onClick={() => go(step - 1)} className="tap shrink-0 whitespace-nowrap text-xs font-bold uppercase tracking-[0.14em] text-muted hover:text-rose-ink">← Back</button>
            ) : (
              <Link href="/cart" className="tap shrink-0 whitespace-nowrap text-xs font-bold uppercase tracking-[0.14em] text-muted hover:text-rose-ink">← Basket</Link>
            )}
            {step < steps.length - 1 ? (
              <button type="button" onClick={() => go(step + 1)} className="press bg-rose px-7 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark">
                Continue to payment
              </button>
            ) : (
              <button type="button" onClick={placeOrder} disabled={placing} className="press flex items-center gap-3 bg-rose px-7 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark disabled:opacity-80">
                {placing && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
                {placing ? "Placing order…" : `Place order · ${formatPrice(total)}`}
              </button>
            )}
          </div>
        </div>

        {/* Summary */}
        <aside className="h-fit rounded-lg bg-cream p-6 lg:sticky lg:top-32">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">Order summary</p>
          <ul className="mt-5 space-y-4">
            {lines.map((line) => {
              const product = findProduct(line.slug, data);
              if (!product) return null;
              return (
                <li key={line.id} className="flex gap-3">
                  <div className="relative">
                    <Image src={product.images[0]} alt="" width={56} height={64} className="h-16 w-14 rounded object-cover" />
                    <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-paper">{line.qty}</span>
                  </div>
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="display-font text-sm font-semibold text-ink">{product.name}</p>
                    <p className="text-subtle">{lineDetail(data.sizeChoice ? sizeFor(product, line.sizeId, data).label : "", line.addons.map((id) => findAddon(id, data)?.name ?? "Extra"))}</p>
                  </div>
                  <p className="text-sm font-semibold text-ink">{formatPrice(linePrice(line, data) * line.qty)}</p>
                </li>
              );
            })}
          </ul>
          <dl className="mt-6 space-y-2.5 border-t border-line pt-5 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="text-ink">{formatPrice(subtotal)}</dd></div>
            {savings > 0 && <div className="flex justify-between font-semibold text-sale"><dt>Offer savings (included)</dt><dd>−{formatPrice(savings)}</dd></div>}
            <div className="flex justify-between">
              <dt className="text-muted">Delivery{zone ? ` · ${zone.label}` : ""}</dt>
              <dd className="text-ink">{!zone ? <span className="text-subtle">Choose area</span> : fee === 0 ? <span className="font-semibold text-sage-ink">Free</span> : formatPrice(fee)}</dd>
            </div>
            {surcharge > 0 && <div className="flex justify-between"><dt className="text-muted">Midnight delivery</dt><dd className="text-ink">{formatPrice(surcharge)}</dd></div>}
            {coupon && <div className="flex justify-between font-semibold text-sale"><dt>Coupon {coupon.code}</dt><dd>−{formatPrice(discount)}</dd></div>}
          </dl>
          <CouponBox lines={lines} applied={coupon} onApply={setCoupon} signedIn={signedIn} />
          <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5">
            <span className="font-bold text-ink">Total</span>
            <span key={total} className="animate-tick display-font text-2xl font-bold text-ink">{formatPrice(total)}</span>
          </div>
          <p className="mt-1 text-right text-[11px] text-subtle">VAT included</p>
        </aside>
      </div>
    </div>
  );
}
