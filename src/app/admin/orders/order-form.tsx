"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { PlusIcon, SearchIcon, TrashIcon } from "@/components/icons";
import { deliveryFee, dhakaNow, getSlot, normalizeBdPhone, zoneForArea } from "@/lib/delivery";
import { channelLabel, isCustomLine, linePrice, orderChannels, type Order, type OrderChannel } from "@/lib/order-model";
import { enabledAddons, findAddon, findProduct, useShopData, type ShopData } from "@/lib/shop-data";
import { toast } from "@/lib/shop-state";
import { knownShops, phoneForShop, type OrderSources } from "@/lib/sourcing";
import type { ManualOrderInput } from "@/lib/validation";
import { addManualOrder, editManualOrder, useSourcing } from "../admin-data";
import { Button, Card, Field, inputClass, money, PageHeader, statusLabels, Switch } from "../ui";

/** One item while it's being typed. Amounts stay text until saved; `price: null` follows the shop's price. */
type Draft = {
  key: string;
  kind: "product" | "custom";
  slug: string;
  sizeId: string;
  addons: string[];
  name: string;
  detail: string;
  message: string;
  qty: string;
  price: string | null;
  shop: string;
  shopPhone: string;
  /** Set when this line is already on the order being edited. */
  savedId?: string;
};

type Existing = { order: Order; sources: OrderSources };

/** The saved lines as the form edits them. Prices are kept as agreed, whatever the shop charges now. */
const draftsOf = ({ order, sources }: Existing): Draft[] =>
  order.lines.map((line) => {
    const source = sources.lines?.find((item) => item.lineId === line.id);
    const custom = isCustomLine(line);
    return {
      key: line.id,
      savedId: line.id,
      kind: custom ? "custom" : "product",
      slug: custom ? "" : line.slug,
      sizeId: line.sizeId,
      addons: line.addons,
      name: line.name ?? "",
      detail: line.detail ?? "",
      message: line.message,
      qty: String(line.qty),
      price: String(line.price ?? 0),
      shop: custom ? (source?.shop ?? "") : "",
      shopPhone: custom ? (source?.phone ?? "") : "",
    };
  });

const OTHER_AREA = "__other";
const isOtherArea = (area: string, data: ShopData) => !zoneForArea(area, data.delivery);
const chip = (active: boolean) =>
  `rounded-full border px-3.5 py-2 text-xs font-semibold transition ${active ? "border-rose bg-rose text-white" : "border-line text-muted hover:border-rose-ink"}`;

/** "1,500" → 1500; empty or not a whole amount → null. */
function taka(value: string) {
  const text = value.replace(/[,\s৳]/g, "");
  return /^\d{1,7}$/.test(text) && Number(text) <= 1_000_000 ? Number(text) : null;
}
const validPhone = (value: string) => normalizeBdPhone(value) !== null || /^\+\d{8,15}$/.test(value.replace(/[\s-]/g, ""));

const autoPrice = (line: Draft, data: ShopData) => (line.kind === "product" ? linePrice({ slug: line.slug, sizeId: line.sizeId as "classic", addons: line.addons }, data) : 0);
const unitPrice = (line: Draft, data: ShopData) => (line.price === null ? autoPrice(line, data) : (taka(line.price) ?? 0));

function Group({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
      {error && <p data-field-error className="mt-1 text-xs font-semibold text-rose-ink">{error}</p>}
    </div>
  );
}

function ProductPicker({ data, onPick }: { data: ShopData; onPick: (slug: string) => void }) {
  const [search, setSearch] = useState("");
  const words = search.trim().toLowerCase();
  const matches = data.products.filter((product) => product.name.toLowerCase().includes(words));
  return (
    <div className="mt-3 rounded-md border border-line">
      <label className="relative block border-b border-line">
        <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
        <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" aria-label="Search products" className="w-full bg-transparent py-3 pl-9 pr-3.5 text-sm text-ink outline-none" />
      </label>
      <ul className="max-h-72 overflow-y-auto p-1">
        {matches.length === 0 && <li className="p-4 text-center text-xs text-subtle">Nothing by that name. Add it as a custom item.</li>}
        {matches.map((product) => (
          <li key={product.slug}>
            <button type="button" onClick={() => onPick(product.slug)} className="flex w-full items-center gap-3 rounded px-2.5 py-2 text-left hover:bg-blush-soft">
              <Image src={product.images[0]} alt="" width={32} height={38} className="h-[38px] w-8 rounded object-cover" />
              <span className="min-w-0 flex-1 truncate text-sm text-ink">{product.name}</span>
              {(product.hidden || product.soldOut) && <span className="shrink-0 text-[11px] font-semibold text-rose-ink">{product.hidden ? "Hidden" : "Sold out"}</span>}
              <span className="shrink-0 text-xs font-bold text-ink">{money(linePrice({ slug: product.slug, sizeId: product.sizes[0].id, addons: [] }, data))}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ItemCard({ line, number, data, errors, onChange, onRemove }: { line: Draft; number: number; data: ShopData; errors: Record<string, string>; onChange: (patch: Partial<Draft>) => void; onRemove: () => void }) {
  const sourcing = useSourcing();
  const product = line.kind === "product" ? findProduct(line.slug, data) : undefined;
  const auto = autoPrice(line, data);
  // Extras already on the order stay listed even if the shop has switched them off since.
  const extras = [...enabledAddons(data), ...line.addons.filter((id) => !enabledAddons(data).some((addon) => addon.id === id)).map((id) => findAddon(id, data) ?? { id, name: "Removed extra", price: 0 })];
  const error = (field: string) => errors[`${line.key}.${field}`];
  return (
    <li className="rounded-md border border-line bg-paper p-4">
      <div className="flex items-start gap-3">
        {product ? (
          <Image src={product.images[0]} alt="" width={44} height={52} className="h-[52px] w-11 shrink-0 rounded object-cover" />
        ) : line.kind === "product" ? (
          <span className="h-[52px] w-11 shrink-0 rounded bg-cream" />
        ) : (
          <span className="flex h-[52px] w-11 shrink-0 items-center justify-center rounded bg-blush text-lg" aria-hidden="true">✏️</span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-subtle">{line.kind === "custom" ? "Custom item" : "From the shop"}</p>
          <p className="truncate text-sm font-semibold text-ink">{product?.name ?? (line.name || `Item ${number}`)}</p>
          <p className="text-xs text-subtle">{money(unitPrice(line, data) * (Number(line.qty) || 0))}</p>
        </div>
        <button type="button" onClick={onRemove} aria-label={`Remove item ${number}`} className="rounded-full p-2 text-subtle hover:bg-blush hover:text-rose-ink">
          <TrashIcon size={16} />
        </button>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {line.kind === "custom" && (
          <>
            <Field label="Item name" error={error("name")} className="sm:col-span-2">
              <input value={line.name} maxLength={100} onChange={(e) => onChange({ name: e.target.value })} placeholder="Custom bouquet" className={inputClass} />
            </Field>
            <Field label="What to make" hint="Flowers, colours, size, wrapping. The customer can see this." className="sm:col-span-2">
              <textarea value={line.detail} maxLength={500} rows={2} onChange={(e) => onChange({ detail: e.target.value })} placeholder="30 red roses with baby's breath, white wrap" className={inputClass} />
            </Field>
          </>
        )}
        {product && data.sizeChoice && product.sizes.length > 1 && (
          <Field label="Size" className="sm:col-span-2">
            <select value={line.sizeId} onChange={(e) => onChange({ sizeId: e.target.value })} className={inputClass}>
              {product.sizes.map((size) => <option key={size.id} value={size.id}>{size.label}</option>)}
            </select>
          </Field>
        )}
        <Field label="How many" error={error("qty")}>
          <input type="number" inputMode="numeric" min={1} max={500} value={line.qty} onChange={(e) => onChange({ qty: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Price of one (৳)" error={error("price")} hint={!product ? undefined : line.price === null ? "The shop's price. Type over it to change it." : `The shop's price is ${money(auto)}.`}>
          <input inputMode="numeric" value={line.price ?? String(auto)} onChange={(e) => onChange({ price: e.target.value })} placeholder="2500" className={inputClass} />
        </Field>
        {line.kind === "product" && extras.length > 0 && (
          <div className="sm:col-span-2">
            <Group label="Extras">
              {extras.map((addon) => {
                const on = line.addons.includes(addon.id);
                return (
                  <button key={addon.id} type="button" aria-pressed={on} onClick={() => onChange({ addons: on ? line.addons.filter((id) => id !== addon.id) : [...line.addons, addon.id] })} className={chip(on)}>
                    {addon.name} +{money(addon.price)}
                  </button>
                );
              })}
            </Group>
            {line.price !== null && <p className="mt-1.5 text-[11px] text-subtle">The price above was set by hand, so it doesn&apos;t change with the extras.</p>}
          </div>
        )}
        <Field label="Card message" hint="Optional. Written on the card." className="sm:col-span-2">
          <textarea value={line.message} maxLength={300} rows={2} onChange={(e) => onChange({ message: e.target.value })} className={inputClass} />
        </Field>
        {line.kind === "custom" && (
          <>
            <Field label="Buy from" hint="Optional and private: the shop you get it from.">
              <input
                value={line.shop}
                maxLength={80}
                list="order-shops"
                onChange={(e) => {
                  const known = phoneForShop(sourcing, e.target.value);
                  onChange({ shop: e.target.value, ...(known ? { shopPhone: known } : {}) });
                }}
                className={inputClass}
              />
            </Field>
            <Field label="Shop phone" hint="Optional">
              <input value={line.shopPhone} maxLength={30} inputMode="tel" onChange={(e) => onChange({ shopPhone: e.target.value })} className={inputClass} />
            </Field>
          </>
        )}
      </div>
    </li>
  );
}

/**
 * The form for a new order. Next.js keeps a page's state after you leave it: a half-typed order is
 * still there when you come back, but once it's saved the next visit starts with an empty form.
 */
export function NewOrderForm() {
  const [round, setRound] = useState(0);
  const savedRef = useRef(false);
  useLayoutEffect(
    () => () => {
      if (!savedRef.current) return;
      savedRef.current = false;
      setRound((n) => n + 1);
    },
    [],
  );
  return <OrderForm key={round} onSaved={() => { savedRef.current = true; }} />;
}

/** Add an order by hand, or edit one that was (`existing`). */
export default function OrderForm({ existing, onSaved }: { existing?: Existing; onSaved?: () => void }) {
  const saved = existing?.order;
  const data = useShopData();
  const sourcing = useSourcing();
  const router = useRouter();
  const pageRef = useRef<HTMLDivElement>(null);
  // The same for every try at saving this form, so a dropped connection can't add the order twice.
  const [requestKey] = useState(() => crypto.randomUUID());
  const [channel, setChannel] = useState<OrderChannel>(saved?.channel ?? "phone");
  const [lines, setLines] = useState<Draft[]>(() => (existing ? draftsOf(existing) : []));
  const [picking, setPicking] = useState(false);
  const [sender, setSender] = useState(saved?.sender ?? { name: "", phone: "", email: "", anonymous: false });
  const [samePerson, setSamePerson] = useState(Boolean(saved && saved.sender.name === saved.recipient.name && saved.sender.phone === saved.recipient.phone));
  const [recipient, setRecipient] = useState(() =>
    saved ? { ...saved.recipient, area: zoneForArea(saved.recipient.area, data.delivery) ? saved.recipient.area : OTHER_AREA } : { name: "", phone: "", area: "", address: "", landmark: "" },
  );
  const [otherArea, setOtherArea] = useState(saved && isOtherArea(saved.recipient.area, data) ? saved.recipient.area : "");
  const [date, setDate] = useState(() => saved?.delivery.date ?? dhakaNow().date);
  const [slot, setSlot] = useState(saved?.delivery.slot ?? "");
  const [fee, setFee] = useState<string | null>(saved ? String(saved.deliveryFee + saved.surcharge) : null);
  const [discount, setDiscount] = useState(saved?.discount ? String(saved.discount) : "");
  const [payment, setPayment] = useState<ManualOrderInput["payment"]>(saved && saved.payment !== "card" ? saved.payment : "cod");
  const wasPaid = saved?.paymentStatus === "paid" || saved?.paymentStatus === "refunded";
  const [paid, setPaid] = useState<"none" | "part" | "full">(wasPaid ? "full" : saved?.advance ? "part" : "none");
  // While editing, "Paid in full" means this much: if the total changes after it, the form asks again.
  const [paidTotal, setPaidTotal] = useState<number | null>(saved && wasPaid ? saved.total : null);
  const [advance, setAdvance] = useState(saved?.advance ? String(saved.advance) : "");
  const [trxId, setTrxId] = useState(saved?.paymentRef ?? "");
  // The order as this form opened it; the server refuses the save if someone changed it since.
  const [seen] = useState({ revision: saved?.revision ?? "", paymentStatus: saved?.paymentStatus ?? "" });
  const [status, setStatus] = useState(0);
  const [note, setNote] = useState(existing?.sources.note ?? "");
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  const subtotal = lines.reduce((sum, line) => sum + unitPrice(line, data) * (Number(line.qty) || 0), 0);
  const isOther = recipient.area === OTHER_AREA;
  const zone = zoneForArea(recipient.area, data.delivery);
  const autoFee = zone ? deliveryFee(zone, subtotal, data.delivery) + (getSlot(slot, data.delivery)?.surcharge ?? 0) : null;
  const feeAmount = fee === null ? autoFee : taka(fee);
  const discountAmount = discount.trim() ? taka(discount) : 0;
  const total = Math.max(0, subtotal + (feeAmount ?? 0) - (discountAmount ?? 0));
  const received = paid === "full" ? total : paid === "part" ? (taka(advance) ?? 0) : 0;

  /** Before a new area or time: a charge that is just the usual one follows the change. */
  const followFee = () => {
    if (fee !== null && taka(fee) === autoFee) setFee(null);
  };
  const paidDiffers = paid === "full" && paidTotal !== null && paidTotal !== total;

  const patchLine = (key: string, patch: Partial<Draft>) => setLines((list) => list.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  const addLine = (line: Partial<Draft>) =>
    setLines((list) => [...list, { key: crypto.randomUUID(), kind: "custom", slug: "", sizeId: "classic", addons: [], name: "", detail: "", message: "", qty: "1", price: "", shop: "", shopPhone: "", ...line }]);

  const check = () => {
    const e: Record<string, string> = {};
    if (lines.length === 0) e.lines = "Add at least one item.";
    for (const line of lines) {
      const qty = Number(line.qty);
      if (!Number.isInteger(qty) || qty < 1 || qty > 500) e[`${line.key}.qty`] = "Enter 1 to 500.";
      if (line.price !== null && taka(line.price) === null) e[`${line.key}.price`] = "Enter the price in taka.";
      if (line.kind === "custom" && !line.name.trim()) e[`${line.key}.name`] = "Say what the item is.";
    }
    if (sender.name.trim().length < 2) e.senderName = "Enter the customer's name.";
    if (!validPhone(sender.phone)) e.senderPhone = "Enter a mobile number, e.g. 01712345678.";
    if (sender.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(sender.email.trim())) e.email = "Check the email, or leave it empty.";
    if (!samePerson && recipient.name.trim().length < 2) e.recipientName = "Enter the recipient's name.";
    if (!samePerson && !validPhone(recipient.phone)) e.recipientPhone = "Enter a mobile number, e.g. 01712345678.";
    if (!recipient.area) e.area = "Choose the area.";
    if (isOther && otherArea.trim().length < 2) e.otherArea = "Type the area.";
    if (recipient.address.trim().length < 5) e.address = "Enter the address.";
    if (!date) e.date = "Choose the date.";
    if (!slot) e.slot = "Choose the time.";
    if (feeAmount === null) e.fee = isOther ? "Type the charge for this area (0 = free)." : fee === null ? "Choose the area first." : "Enter an amount in taka.";
    if (discountAmount === null) e.discount = "Enter an amount in taka.";
    else if (discountAmount > subtotal) e.discount = "More than the items cost.";
    if (paid === "part") {
      const amount = taka(advance);
      if (!amount) e.advance = "Enter the amount received.";
      else if (amount >= total) e.advance = "That's the whole total. Choose “Paid in full”.";
    }
    if (paidDiffers) {
      e.paid =
        total > (paidTotal ?? 0)
          ? `The total is now ${money(total)}, but ${money(paidTotal ?? 0)} was paid. Choose “An advance”, or press “Paid in full” again if the rest has been paid.`
          : `The total is now ${money(total)}, but ${money(paidTotal ?? 0)} was paid. Press “Paid in full” again once you've given back the difference.`;
    }
    if (paid !== "none" && trxId.trim() && !/^[A-Za-z0-9]{6,20}$/.test(trxId.replace(/[\s-]/g, ""))) e.trxId = "6 to 20 letters and numbers, or leave it empty.";
    return e;
  };
  // Shown from the first try at saving; each one goes away as soon as its field is right.
  const errors = tried ? check() : {};

  const save = async () => {
    setTried(true);
    if (Object.keys(check()).length) {
      requestAnimationFrame(() => pageRef.current?.querySelector<HTMLElement>("[data-field-error]")?.scrollIntoView({ block: "center", behavior: "smooth" }));
      return;
    }
    setSaving(true);
    try {
      const input: Omit<ManualOrderInput, "status"> = {
        requestKey,
        channel,
        lines: lines.map((line) => {
          const common = { ...(line.savedId ? { id: line.savedId } : {}), message: line.message.trim(), qty: Number(line.qty), price: unitPrice(line, data) };
          return line.kind === "product"
            ? { kind: "product" as const, slug: line.slug, sizeId: line.sizeId, addons: line.addons, ...common }
            : { kind: "custom" as const, name: line.name.trim(), detail: line.detail.trim(), shop: line.shop.trim(), shopPhone: line.shopPhone.trim(), ...common };
        }),
        sender: { name: sender.name.trim(), phone: sender.phone.trim(), email: sender.email.trim(), anonymous: !samePerson && sender.anonymous },
        recipient: {
          name: (samePerson ? sender.name : recipient.name).trim(),
          phone: (samePerson ? sender.phone : recipient.phone).trim(),
          area: isOther ? otherArea.trim() : recipient.area,
          address: recipient.address.trim(),
          landmark: recipient.landmark.trim(),
        },
        delivery: { date, slot },
        deliveryFee: feeAmount ?? 0,
        discount: discountAmount ?? 0,
        payment,
        received,
        trxId: paid === "none" ? "" : trxId.trim(),
        note: note.trim(),
      };
      if (saved) {
        await editManualOrder(saved.id, { ...input, seen });
        toast(`${saved.id} saved`, "If the customer should know, send them the new details on WhatsApp.");
        router.push(`/admin/orders?id=${saved.id}`);
        return;
      }
      const { id, repeated } = await addManualOrder({ ...input, status });
      if (repeated) toast(`${id} was already saved`, "Changes made after the first try are not in it. Check the order.");
      else toast(`Order ${id} added`, "You can send the customer their order number on WhatsApp.");
      onSaved?.();
      router.push(`/admin/orders?id=${id}`);
    } catch (error) {
      // A dropped connection has no message for people: fetch throws a TypeError.
      if (error instanceof TypeError) toast("No answer from the shop", "Check your internet connection and press Save again. It won't be saved twice.");
      else toast("Order not saved", (error as Error).message);
      setSaving(false);
    }
  };

  return (
    <div ref={pageRef}>
      <PageHeader
        title={saved ? `Edit ${saved.id}` : "Add an order"}
        text={saved ? "The order number stays the same, and the customer's tracking page shows the changes." : "For orders that come by phone, WhatsApp, Facebook or in person. It joins the same list as website orders, and the customer can track it."}
        actions={<Link href={saved ? `/admin/orders?id=${saved.id}` : "/admin/orders"} className="tap text-xs font-bold text-rose-ink">{saved ? "← Back without saving" : "← All orders"}</Link>}
      />
      <datalist id="order-shops">{knownShops(sourcing).map((shop) => <option key={shop} value={shop} />)}</datalist>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-6">
          <Card title="How did they order?">
            <div role="radiogroup" aria-label="How did they order?" className="flex flex-wrap gap-2">
              {orderChannels.map((item) => (
                <button key={item} type="button" role="radio" aria-checked={channel === item} onClick={() => setChannel(item)} className={chip(channel === item)}>
                  {channelLabel[item]}
                </button>
              ))}
            </div>
          </Card>

          <Card title="Items" text="Pick from your products, or add something made just for this customer.">
            {lines.length > 0 && (
              <ul className="mb-4 space-y-4">
                {lines.map((line, index) => (
                  <ItemCard key={line.key} line={line} number={index + 1} data={data} errors={errors} onChange={(patch) => patchLine(line.key, patch)} onRemove={() => setLines((list) => list.filter((item) => item.key !== line.key))} />
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" onClick={() => setPicking((open) => !open)}>
                <PlusIcon size={14} /> From the shop
              </Button>
              <Button variant="ghost" onClick={() => { setPicking(false); addLine({}); }}>
                <PlusIcon size={14} /> Custom item
              </Button>
            </div>
            {picking && (
              <ProductPicker
                data={data}
                onPick={(slug) => {
                  addLine({ kind: "product", slug, sizeId: findProduct(slug, data)?.sizes[0].id ?? "classic", price: null });
                  setPicking(false);
                }}
              />
            )}
            {errors.lines && lines.length === 0 && <p data-field-error className="mt-3 text-xs font-semibold text-rose-ink">{errors.lines}</p>}
          </Card>

          <Card title="Customer" text="The person who called or wrote to you.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" error={errors.senderName}>
                <input value={sender.name} maxLength={80} onChange={(e) => setSender({ ...sender, name: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Mobile" error={errors.senderPhone}>
                <input value={sender.phone} maxLength={20} inputMode="tel" onChange={(e) => setSender({ ...sender, phone: e.target.value })} placeholder="01XXX XXXXXX" className={inputClass} />
              </Field>
              <Field label="Email" hint="Optional" error={errors.email}>
                <input value={sender.email} maxLength={120} inputMode="email" onChange={(e) => setSender({ ...sender, email: e.target.value })} className={inputClass} />
              </Field>
            </div>
          </Card>

          <Card title="Delivery">
            <div className="mb-5 flex items-center justify-between gap-4 rounded-md bg-cream p-4">
              <p className="text-sm text-ink">The customer receives it themself</p>
              <Switch checked={samePerson} onChange={setSamePerson} label="The customer receives it themself" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {!samePerson && (
                <>
                  <Field label="Recipient's name" error={errors.recipientName}>
                    <input value={recipient.name} maxLength={80} onChange={(e) => setRecipient({ ...recipient, name: e.target.value })} className={inputClass} />
                  </Field>
                  <Field label="Recipient's mobile" error={errors.recipientPhone}>
                    <input value={recipient.phone} maxLength={20} inputMode="tel" onChange={(e) => setRecipient({ ...recipient, phone: e.target.value })} placeholder="01XXX XXXXXX" className={inputClass} />
                  </Field>
                </>
              )}
              <Field label="Area" error={errors.area}>
                <select value={recipient.area} onChange={(e) => { followFee(); setRecipient({ ...recipient, area: e.target.value }); }} className={inputClass}>
                  <option value="">Choose an area</option>
                  {data.delivery.zones.map((item) => (
                    <optgroup key={item.id} label={item.label}>
                      {item.areas.map((area) => <option key={area} value={area}>{area}</option>)}
                    </optgroup>
                  ))}
                  <option value={OTHER_AREA}>Somewhere else…</option>
                </select>
              </Field>
              {isOther && (
                <Field label="Which area" error={errors.otherArea}>
                  <input value={otherArea} maxLength={60} onChange={(e) => setOtherArea(e.target.value)} className={inputClass} />
                </Field>
              )}
              <Field label="Address" error={errors.address} className="sm:col-span-2">
                <input value={recipient.address} maxLength={300} onChange={(e) => setRecipient({ ...recipient, address: e.target.value })} placeholder="House, road, block or sector, flat" className={inputClass} />
              </Field>
              <Field label="Landmark" hint="Optional" className="sm:col-span-2">
                <input value={recipient.landmark} maxLength={120} onChange={(e) => setRecipient({ ...recipient, landmark: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Date" error={errors.date}>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
              </Field>
              <Field label="Time" error={errors.slot}>
                <select value={slot} onChange={(e) => { followFee(); setSlot(e.target.value); }} className={inputClass}>
                  <option value="">Choose a time</option>
                  {data.delivery.slots.filter((item) => item.enabled).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  {saved && !data.delivery.slots.some((item) => item.enabled && item.id === saved.delivery.slot) && (
                    <option value={saved.delivery.slot}>{getSlot(saved.delivery.slot, data.delivery)?.label ?? saved.delivery.slot}</option>
                  )}
                </select>
              </Field>
            </div>
            {!samePerson && (
              <div className="mt-5 flex items-center justify-between gap-4">
                <p className="text-sm text-ink">Don&apos;t tell the recipient who sent it</p>
                <Switch checked={sender.anonymous} onChange={(anonymous) => setSender({ ...sender, anonymous })} label="Don't tell the recipient who sent it" />
              </div>
            )}
          </Card>

          <Card title="Payment">
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Delivery charge (৳)" error={errors.fee} hint={fee === null ? "Filled in from the area and time. Type over it to change it." : autoFee === null ? undefined : `Your usual charge is ${money(autoFee)}.`}>
                  <input inputMode="numeric" value={fee ?? (autoFee === null ? "" : String(autoFee))} onChange={(e) => setFee(e.target.value)} className={inputClass} />
                </Field>
                <Field label="Discount (৳)" hint="Optional" error={errors.discount}>
                  <input inputMode="numeric" value={discount} onChange={(e) => setDiscount(e.target.value)} className={inputClass} />
                </Field>
              </div>
              <Group label="Paying by">
                {([["cod", "Cash on delivery"], ["bkash", "bKash"], ...(data.payments.nagad || saved?.payment === "nagad" ? [["nagad", "Nagad"] as const] : [])] as const).map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={payment === value} onClick={() => setPayment(value)} className={chip(payment === value)}>
                    {label}
                  </button>
                ))}
              </Group>
              <Group label="Money received so far" error={errors.paid}>
                {([["none", "Nothing yet"], ["part", "An advance"], ["full", "Paid in full"]] as const).map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={paid === value} onClick={() => {
                      // What was paid before the edit is now part of the new total.
                      if (value === "part" && paidDiffers && !advance) setAdvance(String(paidTotal));
                      if (value === "full" && saved) setPaidTotal(total);
                      setPaid(value);
                    }} className={chip(paid === value)}>
                    {label}
                  </button>
                ))}
              </Group>
              {paid !== "none" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {paid === "part" && (
                    <Field label="Advance received (৳)" error={errors.advance}>
                      <input inputMode="numeric" value={advance} onChange={(e) => setAdvance(e.target.value)} className={inputClass} />
                    </Field>
                  )}
                  <Field label={payment === "nagad" ? "Nagad TrxID" : "bKash TrxID"} hint="Optional. Stops the same payment being used for another order." error={errors.trxId}>
                    <input value={trxId} maxLength={30} onChange={(e) => setTrxId(e.target.value)} className={`${inputClass} font-mono uppercase`} />
                  </Field>
                </div>
              )}
            </div>
          </Card>

          <Card title="For your team">
            <div className="grid gap-4 sm:grid-cols-2">
              {!saved && (
                <Field label="Order status" hint="Change it if the order is already on its way or delivered.">
                  <select value={status} onChange={(e) => setStatus(Number(e.target.value))} className={inputClass}>
                    {statusLabels.map((label, index) => <option key={label} value={index}>{label}</option>)}
                  </select>
                </Field>
              )}
              <Field label="Private note" hint="Optional. Customers never see it." className="sm:col-span-2">
                <textarea value={note} maxLength={1000} rows={3} onChange={(e) => setNote(e.target.value)} className={inputClass} />
              </Field>
            </div>
          </Card>
        </div>

        <aside className="rounded-lg border border-line bg-surface p-5 lg:sticky lg:top-[84px]" aria-label="Order total">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Items</dt><dd className="text-ink">{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="text-ink">{feeAmount === null ? "Not set" : feeAmount === 0 ? "Free" : money(feeAmount)}</dd></div>
            {Boolean(discountAmount) && <div className="flex justify-between text-sale"><dt>Discount</dt><dd>−{money(discountAmount ?? 0)}</dd></div>}
            <div className="flex justify-between border-t border-line pt-2 text-base font-bold text-ink"><dt>Total</dt><dd data-testid="total">{money(total)}</dd></div>
            {received > 0 && <div className="flex justify-between"><dt className="text-muted">Received</dt><dd className="text-ink">−{money(received)}</dd></div>}
            {received > 0 && <div className="flex justify-between font-semibold text-ink"><dt>Still to pay</dt><dd>{money(Math.max(0, total - received))}</dd></div>}
          </dl>
          <Button onClick={() => void save()} disabled={saving} className="mt-5 w-full">
            {saving ? "Saving…" : saved ? "Save changes" : "Save order"}
          </Button>
          {Object.keys(errors).length > 0 && !saving && <p role="alert" className="mt-3 text-xs font-semibold text-rose-ink">Some details are missing. Check the fields marked in red, then save again.</p>}
        </aside>
      </div>
    </div>
  );
}
