"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { CloseIcon, PlusIcon, TrashIcon } from "@/components/icons";
import ProductCard from "@/components/product-card";
import { colours, occasions, productTypes, type Product, type ProductType, type Size } from "@/lib/catalog";
import { saveProduct, slugify, useShopData, type AdminProduct } from "@/lib/shop-data";
import { toast } from "@/lib/shop-state";
import { knownShops, phoneForShop } from "@/lib/sourcing";
import { saveProductSource, useSourcing } from "../admin-data";
import { Button, Field, inputClass, Switch } from "../ui";
import { resizeImage } from "./image-tools";

const badges = ["", "Best seller", "New", "Florist's pick", "Limited"] as const;

/** Web address from the name; a name with no English letters (e.g. Bangla) gets a generated one. */
const autoSlug = (name: string) => slugify(name) || (name.trim() ? `flower-${Date.now().toString(36).slice(-6)}` : "");

const blank = (): AdminProduct => ({
  slug: "",
  name: "",
  type: "mixed",
  occasions: ["just-because"],
  colours: ["mixed"],
  tagline: "",
  description: "",
  sizes: [
    { id: "classic", label: "Classic", detail: "12 stems", price: 1950 },
    { id: "deluxe", label: "Deluxe", detail: "24 stems", price: 3450 },
    { id: "grand", label: "Grand", detail: "50 stems", price: 6450 },
  ],
  images: [],
  included: ["Hand-tied by a Phool Ghor florist", "Premium wrapping paper and satin ribbon", "Free message card", "Flower food and care card"],
  rating: 5,
  reviewCount: 0,
  popularity: 50,
  sameDay: true,
  custom: true,
});

function Chips<T extends string>({ options, value, onChange, label }: { options: { slug: T; label: string }[]; value: T[]; onChange: (next: T[]) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => {
        const active = value.includes(option.slug);
        return (
          <button
            key={option.slug}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? value.filter((v) => v !== option.slug) : [...value, option.slug])}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${active ? "border-rose bg-rose text-white" : "border-line text-muted hover:border-rose-ink"}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default function ProductForm({ product, onClose, onDelete }: { product?: AdminProduct; onClose: () => void; onDelete: (product: AdminProduct) => void }) {
  const data = useShopData();
  const isNew = !product;
  const [draft, setDraft] = useState<AdminProduct>(() => product ?? blank());
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const sourcing = useSourcing();
  const savedSource = product ? sourcing.products[product.slug] : undefined;
  const [source, setSource] = useState(() => ({ shop: savedSource?.shop ?? "", phone: savedSource?.phone ?? "", note: savedSource?.note ?? "" }));
  const shops = knownShops(sourcing);

  const library = [...new Set(data.products.flatMap((p) => p.images).filter((src) => !src.startsWith("data:")))].sort();
  const clearError = (...keys: string[]) => setErrors((current) => (keys.some((key) => current[key]) ? Object.fromEntries(Object.entries(current).filter(([key]) => !keys.includes(key))) : current));

  const set = (patch: Partial<AdminProduct>) => {
    setDraft((current) => ({ ...current, ...patch }));
    // Editing a field clears its error message.
    clearError(...Object.keys(patch));
  };
  const setSize = (index: number, patch: Partial<Size>) => set({ sizes: draft.sizes.map((size, i) => (i === index ? { ...size, ...patch } : size)) });

  const validate = () => {
    const e: Record<string, string> = {};
    if (draft.name.trim().length < 2) e.name = "Give the product a name.";
    if (!draft.slug) e.slug = "Add a web address (slug).";
    else if (data.products.some((p) => p.slug === draft.slug && p.slug !== product?.slug)) e.slug = "Another product already uses this address.";
    if (draft.occasions.length === 0) e.occasions = "Pick at least one occasion.";
    if (draft.colours.length === 0) e.colours = "Pick at least one colour.";
    // Only the sizes on show are checked: with size choices off that's the one price.
    const shown = data.sizeChoice ? draft.sizes : draft.sizes.slice(0, 1);
    if (shown.some((size) => !(size.price > 0))) e.sizes = data.sizeChoice ? "Every size needs a price above 0." : "Enter a price above 0.";
    if (data.sizeChoice && shown.some((size) => !size.label.trim())) e.sizes = "Every size needs a name.";
    if (draft.images.length === 0) e.images = "Add at least one photo.";
    if (draft.tagline.trim().length < 3) e.tagline = "Add a short tagline.";
    if (isNew && !source.shop.trim()) e.shop = "Enter the shop you buy this from.";
    return e;
  };

  const save = () => {
    const e = validate();
    setErrors(e);
    const problems = Object.values(e).filter(Boolean);
    if (problems.length) {
      // The button is at the bottom of a long panel; show what's missing and take the admin to it.
      toast(problems.length === 1 ? "One thing to fix before saving" : `${problems.length} things to fix before saving`, problems.slice(0, 3).join(" "));
      requestAnimationFrame(() => {
        const first = bodyRef.current?.querySelector<HTMLElement>("[data-field-error]");
        first?.scrollIntoView({ behavior: "smooth", block: "center" });
        first?.closest("label")?.querySelector<HTMLElement>("input, textarea, select")?.focus({ preventScroll: true });
      });
      return;
    }
    const clean: AdminProduct = {
      ...draft,
      name: draft.name.trim(),
      tagline: draft.tagline.trim(),
      description: draft.description.trim(),
      included: draft.included.map((item) => item.trim()).filter(Boolean),
      badge: draft.badge || undefined,
    };
    if (!saveProduct(clean, product?.slug)) {
      toast("Couldn't save", "Please try again. Use smaller or fewer uploaded photos.");
      return;
    }
    const shop = source.shop.trim();
    const nextSource = shop ? { shop, ...(source.phone.trim() ? { phone: source.phone.trim() } : {}), ...(source.note.trim() ? { note: source.note.trim() } : {}) } : null;
    const changed =
      (nextSource?.shop ?? "") !== (savedSource?.shop ?? "") ||
      (nextSource?.phone ?? "") !== (savedSource?.phone ?? "") ||
      (nextSource?.note ?? "") !== (savedSource?.note ?? "") ||
      (product && product.slug !== clean.slug && savedSource);
    if (changed) {
      saveProductSource(clean.slug, nextSource, product?.slug).catch((error: Error) => toast("Shop not saved", error.message));
    }
    toast(isNew ? `${clean.name} added` : `${clean.name} saved`, isNew ? "It's live in the shop now." : "The shop shows your changes.");
    onClose();
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const added: string[] = [];
      for (const file of [...files].slice(0, 4)) added.push(await resizeImage(file));
      set({ images: [...draft.images, ...added] });
      setErrors((current) => ({ ...current, images: "" }));
    } catch (error) {
      toast("Photo not added", (error as Error).message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const preview: AdminProduct = { ...draft, name: draft.name || "Product name", tagline: draft.tagline || "Short tagline", images: draft.images.length ? draft.images : ["/products/garden-party.jpg"] };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <h2 className="display-font text-2xl font-bold text-ink">{isNew ? "Add product" : `Edit ${product.name}`}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-muted hover:bg-blush">
          <CloseIcon />
        </button>
      </div>

      <div ref={bodyRef} className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_170px]">
          <div className="space-y-4">
            <Field label="Name" error={errors.name}>
              <input
                value={draft.name}
                onChange={(e) => {
                  set({ name: e.target.value, ...(slugTouched ? {} : { slug: autoSlug(e.target.value) }) });
                }}
                className={inputClass}
                placeholder="e.g. Blush Garden"
              />
            </Field>
            <Field label="Web address" hint={`/product/${draft.slug || "…"}`} error={errors.slug}>
              <input
                value={draft.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set({ slug: slugify(e.target.value) });
                }}
                disabled={!isNew && !product.custom}
                className={inputClass}
              />
            </Field>
            <Field label="Tagline" error={errors.tagline}>
              <input value={draft.tagline} onChange={(e) => set({ tagline: e.target.value })} maxLength={70} className={inputClass} placeholder="e.g. Soft pinks with white lisianthus" />
            </Field>
          </div>
          <div className="pointer-events-none select-none" aria-hidden="true">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Preview</p>
            <ProductCard product={preview} />
          </div>
        </div>

        <div className="rounded-md border border-dashed border-line-strong p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Bought from · private</p>
          <p className="mt-0.5 text-[11px] text-subtle">Only you see this. It shows on every order of this product so you know where to buy it. Customers never see it.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Shop name" error={errors.shop}>
              <input
                value={source.shop}
                list="known-shops"
                onChange={(e) => {
                  const shop = e.target.value;
                  clearError("shop");
                  // Picking a shop used before fills in its phone number.
                  setSource((current) => {
                    const typedByHand = current.phone && current.phone !== phoneForShop(sourcing, current.shop);
                    return { ...current, shop, phone: typedByHand ? current.phone : phoneForShop(sourcing, shop) };
                  });
                  setErrors((current) => ({ ...current, shop: "" }));
                }}
                maxLength={80}
                className={inputClass}
                placeholder="e.g. Shahbag flower market, stall 12"
              />
              <datalist id="known-shops">
                {shops.map((shop) => (
                  <option key={shop} value={shop} />
                ))}
              </datalist>
            </Field>
            <Field label="Shop phone" hint="Optional">
              <input value={source.phone} onChange={(e) => setSource((current) => ({ ...current, phone: e.target.value }))} maxLength={30} inputMode="tel" className={inputClass} placeholder="01XXXXXXXXX" />
            </Field>
          </div>
          <Field label="Note" hint="Optional: contact person, buying price, best time to order…" className="mt-3">
            <input value={source.note} onChange={(e) => setSource((current) => ({ ...current, note: e.target.value }))} maxLength={300} className={inputClass} />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type">
            <select value={draft.type} onChange={(e) => set({ type: e.target.value as ProductType })} className={inputClass}>
              {productTypes.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Badge">
            <select value={draft.badge ?? ""} onChange={(e) => set({ badge: (e.target.value || undefined) as Product["badge"] })} className={inputClass}>
              {badges.map((badge) => (
                <option key={badge} value={badge}>
                  {badge || "No badge"}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Star rating" hint="0 to 5, e.g. 4.8">
            <input type="number" min={0} max={5} step={0.1} value={draft.rating} onChange={(e) => set({ rating: Math.min(5, Math.max(0, Number(e.target.value) || 0)) })} className={inputClass} />
          </Field>
          <Field label="Number of ratings">
            <input type="number" min={0} step={1} value={draft.reviewCount} onChange={(e) => set({ reviewCount: Math.max(0, Math.round(Number(e.target.value) || 0)) })} className={inputClass} />
          </Field>
          <Field label="Best-seller rank" hint="0–100. Higher shows first in Best sellers and Most popular.">
            <input type="number" min={0} max={100} step={1} value={draft.popularity} onChange={(e) => set({ popularity: Math.min(100, Math.max(0, Math.round(Number(e.target.value) || 0))) })} className={inputClass} />
          </Field>
        </div>

        <Field label="Description">
          <textarea value={draft.description} onChange={(e) => set({ description: e.target.value })} rows={3} className={`${inputClass} resize-y`} />
        </Field>

        {data.sizeChoice ? (
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Sizes &amp; prices (৳)</p>
          <div className="mt-2 space-y-2">
            {draft.sizes.map((size, index) => (
              <div key={size.id} className="grid grid-cols-[1fr_1.4fr_110px] gap-2">
                <input aria-label={`Size ${index + 1} name`} value={size.label} onChange={(e) => setSize(index, { label: e.target.value })} className={inputClass} />
                <input aria-label={`Size ${index + 1} detail`} value={size.detail} onChange={(e) => setSize(index, { detail: e.target.value })} className={inputClass} placeholder="e.g. 24 stems" />
                <input
                  aria-label={`Size ${index + 1} price`}
                  type="number"
                  min={1}
                  step={50}
                  value={size.price || ""}
                  onChange={(e) => setSize(index, { price: Math.round(Number(e.target.value)) })}
                  className={inputClass}
                />
              </div>
            ))}
          </div>
          {errors.sizes && <p data-field-error className="mt-1 text-xs font-semibold text-rose-ink">{errors.sizes}</p>}
          <p className="mt-1 text-[11px] text-subtle">Customers pick one of these sizes. Turn size choices off in Sections &amp; payments to sell at one price.</p>
        </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
            <Field label="Price (৳)" error={errors.sizes}>
              <input
                type="number"
                min={1}
                step={50}
                value={draft.sizes[0]?.price || ""}
                onChange={(e) => setSize(0, { price: Math.round(Number(e.target.value)) })}
                className={inputClass}
              />
            </Field>
            <Field label="What they get (optional)" hint="Shown under the price, e.g. 12 roses. Size choices are off in Sections & payments.">
              <input value={draft.sizes[0]?.detail ?? ""} onChange={(e) => setSize(0, { detail: e.target.value })} maxLength={80} className={inputClass} placeholder="e.g. 12 stems" />
            </Field>
          </div>
        )}

        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Photos</p>
          <p className="mt-0.5 text-[11px] text-subtle">The first photo is the main one. Uploads are resized and stored in this browser.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {draft.images.map((src, index) => (
              <div key={`${src.slice(0, 40)}-${index}`} className="group relative">
                <Image src={src} alt="" width={76} height={92} className={`h-[92px] w-[76px] rounded object-cover ${index === 0 ? "ring-2 ring-rose" : ""}`} />
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/55 px-1 py-0.5 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
                  {index > 0 ? (
                    <button type="button" onClick={() => set({ images: [src, ...draft.images.filter((_, i) => i !== index)] })} className="text-[10px] font-bold text-white">
                      Main
                    </button>
                  ) : (
                    <span className="text-[10px] font-bold text-white">Main</span>
                  )}
                  <button type="button" onClick={() => set({ images: draft.images.filter((_, i) => i !== index) })} aria-label="Remove photo" className="text-white">
                    <CloseIcon size={13} />
                  </button>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="flex h-[92px] w-[76px] flex-col items-center justify-center gap-1 rounded border border-dashed border-line-strong text-[10px] font-bold text-muted hover:border-rose-ink hover:text-rose-ink">
              <PlusIcon size={16} />
              {uploading ? "Adding…" : "Upload"}
            </button>
            <button type="button" onClick={() => setLibraryOpen((v) => !v)} aria-expanded={libraryOpen} className="flex h-[92px] w-[76px] flex-col items-center justify-center gap-1 rounded border border-dashed border-line-strong text-[10px] font-bold text-muted hover:border-rose-ink hover:text-rose-ink">
              <PlusIcon size={16} />
              Library
            </button>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
          </div>
          {errors.images && <p data-field-error className="mt-1 text-xs font-semibold text-rose-ink">{errors.images}</p>}
          {libraryOpen && (
            <div className="animate-drop mt-3 grid max-h-[220px] grid-cols-5 gap-2 overflow-y-auto rounded-md border border-line p-2 sm:grid-cols-6">
              {library.map((src) => {
                const used = draft.images.includes(src);
                return (
                  <button
                    key={src}
                    type="button"
                    disabled={used}
                    onClick={() => {
                      set({ images: [...draft.images, src] });
                      setErrors((current) => ({ ...current, images: "" }));
                    }}
                    className="relative aspect-[4/5] overflow-hidden rounded disabled:opacity-35"
                    aria-label={`Add photo ${src.split("/").pop()}`}
                  >
                    <Image src={src} alt="" fill sizes="80px" className="object-cover" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <Field label="Occasions" error={errors.occasions}>
          <Chips options={occasions} value={draft.occasions} onChange={(next) => set({ occasions: next })} label="Occasions" />
        </Field>
        <Field label="Colours" error={errors.colours}>
          <Chips options={colours} value={draft.colours} onChange={(next) => set({ colours: next })} label="Colours" />
        </Field>

        <Field label="What's included" hint="One item per line">
          <textarea value={draft.included.join("\n")} onChange={(e) => set({ included: e.target.value.split("\n") })} rows={4} className={`${inputClass} resize-y`} />
        </Field>

        <div className="space-y-3 rounded-md bg-cream p-4">
          {[
            { key: "sameDay", label: "Same-day delivery", hint: "Can be made and delivered on the day it's ordered.", value: draft.sameDay, on: (v: boolean) => set({ sameDay: v }) },
            { key: "soldOut", label: "In stock", hint: "Off = shown as sold out, can't be added to a basket.", value: !draft.soldOut, on: (v: boolean) => set({ soldOut: !v }) },
            { key: "hidden", label: "Visible in the shop", hint: "Off = hidden everywhere in the shop.", value: !draft.hidden, on: (v: boolean) => set({ hidden: !v }) },
          ].map((row) => (
            <div key={row.key} className="flex items-center justify-between gap-4">
              <span>
                <span className="block text-sm font-semibold text-ink">{row.label}</span>
                <span className="block text-[11px] text-subtle">{row.hint}</span>
              </span>
              <Switch checked={row.value} onChange={row.on} label={row.label} />
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper px-6 py-4">
        {isNew ? (
          <span className="text-[11px] text-subtle">New products go live as soon as you save.</span>
        ) : (
          <Button variant="danger" onClick={() => onDelete(product)}>
            <TrashIcon size={15} /> Delete product
          </Button>
        )}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>{isNew ? "Add product" : "Save changes"}</Button>
        </div>
      </div>
    </div>
  );
}
