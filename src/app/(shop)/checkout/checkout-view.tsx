"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import DeliveryPicker from "@/components/delivery-picker";
import Turnstile, { turnstileSiteKey } from "@/components/turnstile";
import { BagIcon, CheckIcon, GoogleIcon, ShieldIcon, TicketIcon } from "@/components/icons";
import { formatPrice } from "@/lib/addons";
import { deliveryFee, formatDate, getSlot, normalizeBdPhone, relativeDayLabel, zoneForArea } from "@/lib/delivery";
import { signInWithGoogle, useAuth, type SavedAddress } from "@/lib/auth";
import { apiFetch } from "@/lib/firebase/fetch";
import { findAddon, findProduct, useShopData } from "@/lib/shop-data";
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

const steps = ["Delivery", "Your details", "Payment", "Review"] as const;

const paymentMethods = [
  { id: "bkash", label: "bKash", note: "Pay with your bKash account. You'll approve it in the bKash app." },
  { id: "nagad", label: "Nagad", note: "Pay with your Nagad account. You'll approve it in the Nagad app." },
  { id: "card", label: "Visa / Mastercard / Amex", note: "Bangladeshi and international cards. Ideal if you're sending from abroad." },
  { id: "cod", label: "Cash on delivery", note: "Pay our rider in cash on delivery. Dhaka city only, so please let the recipient know the amount." },
] as const;

type Sender = Order["sender"];
type Errors = Record<string, string>;

function Field({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{label}</span>
      {children}
      {error ? <span className="animate-drop mt-1.5 block text-xs font-semibold text-rose-ink">{error}</span> : hint ? <span className="mt-1.5 block text-[11px] text-subtle">{hint}</span> : null}
    </label>
  );
}

const inputClass = (error?: string) =>
  `mt-2 w-full rounded-md border bg-surface px-4 py-3 text-sm text-ink outline-none transition focus:border-rose-ink ${error ? "border-rose-ink" : "border-line"}`;

type AppliedCoupon = { code: string; discount: number; description: string };

function SignInPrompt() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-5 py-4">
      <p className="text-sm text-muted">
        <strong className="text-ink">Ordering often?</strong> Sign in to save your addresses and get member coupons. It&apos;s optional.
      </p>
      <button type="button" onClick={() => void signInWithGoogle()} className="press flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2 text-xs font-bold text-ink hover:border-rose-ink">
        <GoogleIcon size={16} /> Sign in with Google
      </button>
    </div>
  );
}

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
    const { data } = await apiFetch("/api/coupons/validate", { method: "POST", json: { code: value, lines } });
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
        <button type="button" onClick={() => onApply(null)} className="text-xs font-semibold text-muted hover:text-rose-ink">Remove</button>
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
  const [errors, setErrors] = useState<Errors>({});
  const [recipient, setRecipient] = useState<Recipient>({ name: "", phone: "", area: "", address: "", landmark: "" });
  const [sender, setSender] = useState<Sender>({ name: "", phone: "", email: "", anonymous: false });
  const [paymentChoice, setPayment] = useState<Order["payment"]>(onlinePayments ? "bkash" : "cod");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [agreed, setAgreed] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState("");
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [saveAddress, setSaveAddress] = useState(false);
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
  // Online methods only once a payment gateway is connected; until then cash on delivery only.
  const methods = paymentMethods.filter((method) => data.payments[method.id] && (method.id === "cod" || onlinePayments));
  const payment = methods.some((method) => method.id === paymentChoice) ? paymentChoice : (methods[0]?.id ?? paymentChoice);
  const subtotal = cartSubtotal(lines, data);
  const savings = cartSavings(lines, data);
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
      if (recipient.name.trim().length < 2) e.rName = "Enter the recipient's name.";
      if (!normalizeBdPhone(recipient.phone)) e.rPhone = "Enter a valid Bangladeshi mobile number, e.g. 01712 345678.";
      if (!recipient.area) e.area = "Choose the delivery area.";
      if (recipient.address.trim().length < 8) e.address = "Enter the full address: house, road and block or sector.";
      if (zone?.id === "outer" && delivery.slot === "midnight") e.delivery = "Midnight delivery is available in Dhaka city only.";
    }
    if (index === 1) {
      if (sender.name.trim().length < 2) e.sName = "Enter your name.";
      if (!normalizeBdPhone(sender.phone) && !/^\+\d{8,15}$/.test(sender.phone.replace(/[\s-]/g, ""))) e.sPhone = "Enter a mobile number (BD or international with +country code).";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(sender.email.trim())) e.email = "Enter a valid email for your receipt.";
    }
    if (index === 2) {
      if (methods.length === 0) e.payment = "Online ordering is paused. Please call us to order.";
      else if (payment === "cod" && zone && !zone.cod && !onlinePayments) e.payment = `Cash on delivery isn't available in ${zone.label}, and online payment isn't set up yet. Please call us to order.`;
      else if (payment === "cod" && zone && !zone.cod) e.payment = `Cash on delivery isn't available in ${zone.label}.`;
    }
    if (index === 3 && !agreed) e.agree = "Please accept the substitution and delivery policy.";
    return e;
  };

  const go = (next: number) => {
    if (next > step) {
      for (let i = step; i < next; i++) {
        const e = validate(i);
        if (Object.keys(e).length) {
          setErrors(e);
          setStep(i);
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
    for (let i = 0; i <= 3; i++) {
      const e = validate(i);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(i);
        return;
      }
    }
    if (turnstileSiteKey && !turnstileToken) {
      setPlaceError("Please wait a moment for the \"I'm not a robot\" check, then try again.");
      return;
    }
    setPlacing(true);
    setPlaceError("");
    void apiFetch("/api/orders", {
      method: "POST",
      json: {
        lines,
        delivery: { date: delivery.date, slot: delivery.slot },
        sender,
        recipient,
        payment,
        couponCode: coupon?.code,
        saveAddress: signedIn && saveAddress ? { label: addressLabel.trim() || recipient.name.trim() } : null,
        turnstileToken: turnstileToken || undefined,
      },
    }).then(({ ok, data }) => {
      const result = data as { order?: Order; paymentUrl?: string | null; error?: string };
      if (!ok || !result.order) {
        setPlacing(false);
        setPlaceError(result.error ?? "We couldn't place your order. Please try again.");
        // A token is good for one check only.
        setTurnstileToken("");
        setTurnstileReset((n) => n + 1);
        return;
      }
      rememberOrder(result.order);
      cartStore.set([]);
      deliveryStore.set({ date: null, slot: null });
      // Online payment: off to the gateway; it sends the customer back to the order page.
      if (result.paymentUrl) window.location.assign(result.paymentUrl);
      else router.push(`/order?id=${result.order.id}`);
    });
  };

  const slot = getSlot(delivery.slot ?? undefined, cfg);

  return (
    <div ref={topRef} className="mx-auto max-w-[1160px] scroll-mt-32 px-5 pb-20 pt-10 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">Secure checkout</p>
          <h1 className="display-font mt-2 text-4xl font-bold tracking-[-0.03em] text-ink sm:text-5xl">Almost there.</h1>
        </div>
        <p className="flex items-center gap-2 text-xs text-subtle"><ShieldIcon size={16} className="text-sage-ink" /> {onlinePayments ? "Payments are handled securely by SSLCommerz." : "Pay in cash when your flowers arrive."}</p>
      </div>

      {/* Progress */}
      <ol className="relative mt-10 grid grid-cols-4" aria-label="Checkout steps">
        <div className="absolute left-[12.5%] right-[12.5%] top-4 h-0.5 bg-line" aria-hidden="true">
          <div className="h-full bg-rose transition-[width] duration-700 ease-out" style={{ width: `${(step / (steps.length - 1)) * 100}%` }} />
        </div>
        {steps.map((label, index) => (
          <li key={label} className="relative flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => index < step && go(index)}
              disabled={index > step}
              aria-current={index === step ? "step" : undefined}
              className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition duration-500 ${index < step ? "border-rose bg-rose text-white" : index === step ? "scale-110 border-rose bg-paper text-rose-ink" : "border-line bg-paper text-subtle"}`}
            >
              {index < step ? <CheckIcon size={15} /> : index + 1}
            </button>
            <span className={`text-[11px] font-semibold sm:text-xs ${index <= step ? "text-ink" : "text-subtle"}`}>{label}</span>
          </li>
        ))}
      </ol>

      {problemCount > 0 && (
        <div role="alert" className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-ink/30 bg-blush-soft px-5 py-4 text-sm text-ink">
          <span>
            {problemCount === 1 ? "One item" : `${problemCount} items`} in your basket can&apos;t be ordered right now. Remove {problemCount === 1 ? "it" : "them"} to continue.
          </span>
          <Link href="/cart" className="text-xs font-bold uppercase tracking-wider text-rose-ink">Edit basket →</Link>
        </div>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="-mx-1 overflow-x-clip px-1">
          <div key={step} style={{ animation: `${direction === 1 ? "step-in-right" : "step-in-left"} 420ms cubic-bezier(0.2,0.8,0.2,1) both` }}>
            {step === 0 && (
              <div className="space-y-8">
                {user === null && <SignInPrompt />}
                <section>
                  <h2 className="display-font text-2xl font-bold text-ink">When should it arrive?</h2>
                  <div className="mt-4">
                    <DeliveryPicker allSameDay={allSameDay} error={errors.delivery} />
                  </div>
                </section>
                <section className="space-y-5">
                  <h2 className="display-font text-2xl font-bold text-ink">Who is it for?</h2>
                  {profile && profile.addresses.length > 0 && (
                    <AddressPicker addresses={profile.addresses} onPick={({ name, phone, area, address, landmark }) => setRecipient({ name, phone, area, address, landmark })} />
                  )}
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Recipient's name" error={errors.rName}>
                      <input className={inputClass(errors.rName)} value={recipient.name} onChange={(e) => setRecipient({ ...recipient, name: e.target.value })} autoComplete="off" />
                    </Field>
                    <Field label="Recipient's mobile" error={errors.rPhone} hint="Our rider calls before arriving.">
                      <input className={inputClass(errors.rPhone)} value={recipient.phone} onChange={(e) => setRecipient({ ...recipient, phone: e.target.value })} inputMode="tel" placeholder="01XXX XXXXXX" />
                    </Field>
                  </div>
                  <Field label="Area" error={errors.area}>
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
                  <Field label="Full address" error={errors.address}>
                    <textarea rows={2} className={`${inputClass(errors.address)} resize-none`} value={recipient.address} onChange={(e) => setRecipient({ ...recipient, address: e.target.value })} placeholder="House, road, block/sector, flat or floor" />
                  </Field>
                  <Field label="Landmark (optional)" hint="Helps our rider find it faster.">
                    <input className={inputClass()} value={recipient.landmark} onChange={(e) => setRecipient({ ...recipient, landmark: e.target.value })} placeholder="e.g. opposite the mosque, near the school gate" />
                  </Field>
                  {signedIn && (
                    <div className="rounded-md bg-blush-soft p-4">
                      <label className="flex cursor-pointer items-center gap-3">
                        <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="h-4 w-4 accent-[var(--rose)]" />
                        <span className="text-sm font-semibold text-ink">Save this address to my account</span>
                      </label>
                      {saveAddress && (
                        <input value={addressLabel} onChange={(e) => setAddressLabel(e.target.value)} maxLength={40} placeholder="Label, e.g. Ammu's home" aria-label="Address label" className={`${inputClass()} !mt-3`} />
                      )}
                    </div>
                  )}
                </section>
              </div>
            )}

            {step === 1 && (
              <section className="space-y-5">
                <h2 className="display-font text-2xl font-bold text-ink">Your details</h2>
                <p className="text-sm text-muted">We send updates and the delivery photo here.</p>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Your name" error={errors.sName}>
                    <input className={inputClass(errors.sName)} value={sender.name} onChange={(e) => setSender({ ...sender, name: e.target.value })} autoComplete="name" />
                  </Field>
                  <Field label="Your mobile / WhatsApp" error={errors.sPhone}>
                    <input className={inputClass(errors.sPhone)} value={sender.phone} onChange={(e) => setSender({ ...sender, phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="01XXX XXXXXX or +44…" />
                  </Field>
                </div>
                <Field label="Email" error={errors.email}>
                  <input type="email" className={inputClass(errors.email)} value={sender.email} onChange={(e) => setSender({ ...sender, email: e.target.value })} autoComplete="email" />
                </Field>
                <label className="flex cursor-pointer items-start gap-3 rounded-md bg-blush-soft p-4">
                  <input type="checkbox" checked={sender.anonymous} onChange={(e) => setSender({ ...sender, anonymous: e.target.checked })} className="mt-0.5 h-4 w-4 accent-[var(--rose)]" />
                  <span>
                    <span className="block text-sm font-semibold text-ink">Send anonymously</span>
                    <span className="block text-xs text-subtle">We won&apos;t tell the recipient who sent it, unless your card message does.</span>
                  </span>
                </label>
              </section>
            )}

            {step === 2 && (
              <section>
                <h2 className="display-font text-2xl font-bold text-ink">How would you like to pay?</h2>
                <div role="radiogroup" aria-label="Payment method" className="mt-5 space-y-3">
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
                        className={`press flex w-full items-start gap-4 rounded-lg border p-5 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${active ? "border-rose bg-blush-soft shadow-[0_0_0_1px_var(--rose)]" : "border-line bg-surface hover:border-rose-ink"}`}
                      >
                        <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${active ? "border-rose" : "border-line-strong"}`}>
                          {active && <span className="animate-pop h-2.5 w-2.5 rounded-full bg-rose" />}
                        </span>
                        <span>
                          <span className="block font-bold text-ink">{method.label}</span>
                          <span className="mt-1 block text-xs leading-5 text-subtle">{disabled ? "Not available for Greater Dhaka addresses." : method.note}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {errors.payment && <p className="mt-3 text-xs font-semibold text-rose-ink">{errors.payment}</p>}
              </section>
            )}

            {step === 3 && (
              <section className="space-y-6">
                <h2 className="display-font text-2xl font-bold text-ink">Check everything looks right</h2>
                {[
                  {
                    title: "Delivery",
                    to: 0,
                    body: (
                      <>
                        <p className="font-semibold text-ink">{delivery.date && relativeDayLabel(delivery.date)}{delivery.date && ` · ${formatDate(delivery.date, "long")}`}</p>
                        <p>{slot?.label}</p>
                        <p className="mt-2 font-semibold text-ink">{recipient.name} · {recipient.phone}</p>
                        <p>{recipient.address}, {recipient.area}{recipient.landmark && ` (${recipient.landmark})`}</p>
                      </>
                    ),
                  },
                  { title: "From", to: 1, body: <p>{sender.name} · {sender.phone} · {sender.email}{sender.anonymous && " · sent anonymously"}</p> },
                  { title: "Payment", to: 2, body: <p>{paymentMethods.find((m) => m.id === payment)?.label}</p> },
                ].map((block) => (
                  <div key={block.title} className="rounded-lg border border-line bg-surface p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-rose-ink">{block.title}</p>
                      <button type="button" onClick={() => go(block.to)} className="text-xs font-semibold text-muted underline-offset-4 hover:text-rose-ink hover:underline">Edit</button>
                    </div>
                    <div className="mt-2 text-sm leading-6 text-muted">{block.body}</div>
                  </div>
                ))}
                <label className="flex cursor-pointer items-start gap-3">
                  <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--rose)]" />
                  <span className="text-sm text-muted">
                    I understand flowers are seasonal and may be substituted with stems of equal or higher value, and I accept the <Link href="/delivery" className="text-rose-ink underline">delivery policy</Link>.
                  </span>
                </label>
                {errors.agree && <p className="text-xs font-semibold text-rose-ink">{errors.agree}</p>}
                <Turnstile onToken={setTurnstileToken} resetKey={turnstileReset} />
                {placeError && <p role="alert" className="rounded-md bg-blush px-4 py-3 text-sm text-rose-ink">{placeError}</p>}
              </section>
            )}
          </div>

          <div className="mt-10 flex items-center justify-between gap-4 border-t border-line pt-6">
            {step > 0 ? (
              <button type="button" onClick={() => go(step - 1)} className="text-xs font-bold uppercase tracking-[0.14em] text-muted hover:text-rose-ink">← Back</button>
            ) : (
              <Link href="/cart" className="text-xs font-bold uppercase tracking-[0.14em] text-muted hover:text-rose-ink">← Basket</Link>
            )}
            {step < 3 ? (
              <button type="button" onClick={() => go(step + 1)} className="press bg-rose px-8 py-4 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark">
                Continue to {steps[step + 1].toLowerCase()}
              </button>
            ) : (
              <button type="button" onClick={placeOrder} disabled={placing} className="press flex items-center gap-3 bg-rose px-8 py-4 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark disabled:opacity-80">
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
                    <p className="text-subtle">{product.sizes.find((s) => s.id === line.sizeId)?.label}{line.addons.length > 0 && ` + ${line.addons.map((id) => findAddon(id, data)?.name ?? "Extra").join(", ")}`}</p>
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
