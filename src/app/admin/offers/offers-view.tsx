"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Dialog } from "@/components/dialog";
import { CloseIcon, PlusIcon, TrashIcon } from "@/components/icons";
import PriceTag from "@/components/price-tag";
import { productTypes, typeLabel } from "@/lib/catalog";
import { formatDate } from "@/lib/delivery";
import { offerApplies, offerStatus, offerText, priceSize, type Offer, type OfferStatus } from "@/lib/offers";
import { saveShopData, useShopData } from "@/lib/shop-data";
import { toast } from "@/lib/shop-state";
import { Button, Card, Field, inputClass, PageHeader, Switch } from "../ui";

const statusStyle: Record<OfferStatus, [string, string]> = {
  live: ["Live", "bg-sage text-sage-ink"],
  scheduled: ["Scheduled", "bg-[#e3e8f4] text-[#3d5385]"],
  ended: ["Ended", "bg-line text-muted"],
  off: ["Off", "bg-line text-muted"],
};

const blank = (): Offer => ({ id: "", name: "", kind: "percent", value: 10, scope: "all", types: [], products: [], startDate: "", endDate: "", enabled: true });

function scopeText(offer: Offer, productName: (slug: string) => string) {
  if (offer.scope === "all") return "All products";
  if (offer.scope === "types") return offer.types.map(typeLabel).join(", ") || "No product types chosen";
  return offer.products.length <= 3 ? offer.products.map(productName).join(", ") || "No products chosen" : `${offer.products.length} products`;
}

function OfferForm({ offer, onClose }: { offer: Offer; onClose: () => void }) {
  const data = useShopData();
  const [draft, setDraft] = useState(offer);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const set = (patch: Partial<Offer>) => setDraft((d) => ({ ...d, ...patch }));
  const isNew = !offer.id;
  const affected = data.products.filter((p) => offerApplies(draft, p));
  const preview = affected[0];
  const matches = data.products.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()));
  // The smallest size price among affected products: a taka discount must stay below it.
  const lowest = Math.min(...affected.flatMap((p) => p.sizes.map((s) => s.price)));

  const submit = () => {
    const e: Record<string, string> = {};
    if (!draft.name.trim()) e.name = "Give the offer a name, e.g. Eid offer.";
    if (draft.kind === "percent" && !(draft.value >= 1 && draft.value <= 90)) e.value = "Use a percentage from 1 to 90.";
    if (draft.kind === "amount" && !(draft.value >= 1)) e.value = "Enter the taka amount off.";
    else if (draft.kind === "amount" && affected.length && draft.value >= lowest) e.value = `Must be less than ৳${lowest.toLocaleString("en-IN")}, the cheapest size it applies to.`;
    if (draft.scope === "types" && draft.types.length === 0) e.scope = "Pick at least one product type.";
    if (draft.scope === "products" && draft.products.length === 0) e.scope = "Pick at least one product.";
    if (draft.startDate && draft.endDate && draft.endDate < draft.startDate) e.dates = "The end date is before the start date.";
    setErrors(e);
    if (Object.keys(e).length) return;
    const clean = { ...draft, name: draft.name.trim(), value: Math.round(draft.value) };
    const offers = isNew ? [{ ...clean, id: `o-${Date.now().toString(36)}` }, ...data.offers] : data.offers.map((o) => (o.id === offer.id ? clean : o));
    if (!saveShopData({ offers })) return toast("Couldn't save", "Browser storage is full.");
    toast(isNew ? "Offer created" : "Offer saved", offerStatus(clean) === "live" ? "Prices in the shop are updated." : undefined);
    onClose();
  };

  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <h2 className="display-font text-2xl font-bold text-ink">{isNew ? "New offer" : "Edit offer"}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-muted hover:bg-blush">
          <CloseIcon />
        </button>
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto p-6">
        <Field label="Offer name" hint="Shown to customers on the product photo, e.g. Eid offer, Rose week." error={errors.name}>
          <input value={draft.name} maxLength={24} onChange={(e) => set({ name: e.target.value })} className={inputClass} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Discount type">
            <select value={draft.kind} onChange={(e) => set({ kind: e.target.value as Offer["kind"], value: e.target.value === "percent" ? 10 : 100 })} className={inputClass}>
              <option value="percent">Percentage off (%)</option>
              <option value="amount">Taka off each size (৳)</option>
            </select>
          </Field>
          <Field label={draft.kind === "percent" ? "Percent off" : "Taka off"} error={errors.value}>
            <input type="number" min={1} max={draft.kind === "percent" ? 90 : undefined} step={draft.kind === "percent" ? 1 : 10} value={draft.value || ""} onChange={(e) => set({ value: Number(e.target.value) })} className={inputClass} />
          </Field>
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Applies to</p>
          <div role="radiogroup" aria-label="Applies to" className="mt-2 grid gap-2 sm:grid-cols-3">
            {([
              ["all", "All products"],
              ["types", "Product types"],
              ["products", "Chosen products"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={draft.scope === value}
                onClick={() => set({ scope: value })}
                className={`rounded-md border px-3 py-2.5 text-sm font-semibold ${draft.scope === value ? "border-rose bg-blush text-rose-ink" : "border-line bg-surface text-ink hover:border-rose-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {draft.scope === "types" && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {productTypes.map((t) => (
                <button
                  key={t.slug}
                  type="button"
                  aria-pressed={draft.types.includes(t.slug)}
                  onClick={() => set({ types: toggle(draft.types, t.slug) })}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${draft.types.includes(t.slug) ? "border-rose bg-rose text-white" : "border-line text-muted hover:border-rose-ink"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
          {draft.scope === "products" && (
            <div className="mt-3 rounded-md border border-line">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" aria-label="Search products" className="w-full border-b border-line bg-transparent px-3.5 py-2.5 text-sm outline-none" />
              <ul className="max-h-60 overflow-y-auto p-1">
                {matches.map((p) => (
                  <li key={p.slug}>
                    <label className="flex cursor-pointer items-center gap-3 rounded px-2.5 py-2 hover:bg-blush-soft">
                      <input type="checkbox" checked={draft.products.includes(p.slug)} onChange={() => set({ products: toggle(draft.products, p.slug) })} className="h-4 w-4 accent-[var(--rose)]" />
                      <Image src={p.images[0]} alt="" width={28} height={34} className="h-[34px] w-7 rounded object-cover" />
                      <span className="flex-1 text-sm text-ink">{p.name}</span>
                      <span className="text-xs text-subtle">{typeLabel(p.type)}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {errors.scope && <p className="mt-1 text-xs font-semibold text-rose-ink">{errors.scope}</p>}
        </div>

        <div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Starts" hint="Empty = starts now.">
              <input type="date" value={draft.startDate} onChange={(e) => set({ startDate: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Ends" hint="Empty = runs until you switch it off. Includes this whole day.">
              <input type="date" value={draft.endDate} onChange={(e) => set({ endDate: e.target.value })} className={inputClass} />
            </Field>
          </div>
          {errors.dates && <p className="mt-1 text-xs font-semibold text-rose-ink">{errors.dates}</p>}
        </div>

        <div className="flex items-center justify-between gap-4">
          <span>
            <span className="block text-sm font-semibold text-ink">Offer on</span>
            <span className="block text-[11px] text-subtle">Off = saved but not applied.</span>
          </span>
          <Switch checked={draft.enabled} onChange={(enabled) => set({ enabled })} label="Offer on" />
        </div>

        <div className="rounded-lg bg-cream p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Preview · {affected.length} product{affected.length === 1 ? "" : "s"}</p>
          {preview && draft.value > 0 ? (
            <div className="mt-3 flex items-center gap-4">
              <Image src={preview.images[0]} alt="" width={56} height={68} className="h-[68px] w-14 rounded object-cover" />
              <div>
                <p className="text-sm font-semibold text-ink">
                  {preview.name} · {preview.sizes[0].label}
                </p>
                <PriceTag pricing={priceSize(preview, preview.sizes[0], [{ ...draft, enabled: true, startDate: "", endDate: "" }])} />
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-subtle">Choose what the offer applies to.</p>
          )}
          <p className="mt-3 text-[11px] leading-5 text-subtle">If two offers cover the same product, customers get the bigger discount. Orders already placed keep their price.</p>
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-line bg-paper px-6 py-4">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={submit}>{isNew ? "Create offer" : "Save offer"}</Button>
      </div>
    </div>
  );
}

export default function OffersView() {
  const data = useShopData();
  const [editing, setEditing] = useState<Offer | null>(null);
  const [deleting, setDeleting] = useState<Offer | null>(null);
  const productName = (slug: string) => data.products.find((p) => p.slug === slug)?.name ?? "Removed product";
  const live = data.offers.filter((o) => offerStatus(o) === "live");
  const discounted = useMemo(() => data.products.filter((p) => !p.hidden && live.some((o) => offerApplies(o, p))).length, [data.products, live]);

  return (
    <>
      <PageHeader
        title="Offers"
        text={`${live.length} live offer${live.length === 1 ? "" : "s"}, ${discounted} product${discounted === 1 ? "" : "s"} discounted. Customers see the sale price, the old price crossed out and how much they save.`}
        actions={
          <Button onClick={() => setEditing(blank())}>
            <PlusIcon size={14} /> New offer
          </Button>
        }
      />
      {data.offers.length === 0 ? (
        <Card>
          <p className="py-10 text-center text-sm text-subtle">No offers yet. Create one to put products on sale.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.offers.map((offer) => {
            const status = offerStatus(offer);
            const count = data.products.filter((p) => offerApplies(offer, p)).length;
            return (
              <Card key={offer.id} className={status === "ended" || status === "off" ? "opacity-70" : ""}>
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => setEditing(offer)} className="min-w-0 text-left">
                    <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-bold ${statusStyle[status][1]}`}>{statusStyle[status][0]}</span>
                    <span className="display-font mt-2 block text-2xl font-bold text-ink">{offer.name}</span>
                    <span className="mt-1 block text-lg font-bold text-sale">{offerText(offer)}</span>
                  </button>
                  <Switch
                    checked={offer.enabled}
                    onChange={(enabled) => {
                      saveShopData({ offers: data.offers.map((o) => (o.id === offer.id ? { ...o, enabled } : o)) });
                      toast(`${offer.name} ${enabled ? "turned on" : "turned off"}`, "Prices in the shop are updated.");
                    }}
                    label={`${offer.name} on`}
                  />
                </div>
                <dl className="mt-4 space-y-1.5 text-sm">
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-subtle">Applies to</dt>
                    <dd className="text-ink">
                      {scopeText(offer, productName)} <span className="text-subtle">({count})</span>
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-subtle">Dates</dt>
                    <dd className="text-ink">
                      {offer.startDate ? formatDate(offer.startDate) : "Now"} → {offer.endDate ? formatDate(offer.endDate) : "until switched off"}
                    </dd>
                  </div>
                </dl>
                <div className="mt-5 flex gap-2">
                  <Button variant="ghost" onClick={() => setEditing(offer)}>
                    Edit
                  </Button>
                  <button type="button" onClick={() => setDeleting(offer)} aria-label={`Delete ${offer.name}`} className="rounded p-2 text-rose-ink hover:bg-blush">
                    <TrashIcon size={16} />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={!!editing} onClose={() => setEditing(null)} label="Offer" variant="right" className="flex flex-col sm:!w-[600px] sm:!max-w-[92vw]">
        {editing && <OfferForm key={editing.id || "new"} offer={editing} onClose={() => setEditing(null)} />}
      </Dialog>
      <Dialog open={!!deleting} onClose={() => setDeleting(null)} label="Delete offer" variant="top" className="rounded-lg p-6">
        <h2 className="display-font text-2xl font-bold text-ink">Delete {deleting?.name}?</h2>
        <p className="mt-3 text-sm text-muted">Prices go back to normal straight away. To pause it instead, switch it off.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              saveShopData({ offers: data.offers.filter((o) => o.id !== deleting?.id) });
              toast("Offer deleted");
              setDeleting(null);
            }}
          >
            Delete
          </Button>
        </div>
      </Dialog>
    </>
  );
}
