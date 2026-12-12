"use client";

// Everything the admin panel controls, in one place.
// Demo: saved in this browser's localStorage. To move to a database later, reimplement the
// read/write functions in this file (e.g. with Supabase + server actions); pages only use these.

import { useMemo } from "react";
import { addons as seedAddons, type Addon } from "@/lib/addons";
import { matchesQuery, occasions, products as seedProducts, productTypes, type OccasionSlug, type Product, type ProductType } from "@/lib/catalog";
import { defaultDelivery, type DeliveryConfig } from "@/lib/delivery";
import { defaultOffers, fromPricing, priceSize, type Offer } from "@/lib/offers";
import { reviews as seedReviews, type Review } from "@/lib/reviews";
import { defaultSiteContent, mergeContent, type SiteContent } from "@/lib/site-content";
import { createStore } from "@/lib/store";

export type SectionKey = "plants";
export type PaymentMethod = "bkash" | "nagad" | "card" | "cod";

export type AdminProduct = Product & { hidden?: boolean; soldOut?: boolean; custom?: boolean };
export type ShopAddon = Addon & { enabled: boolean; section?: SectionKey };
export type ShopReview = Review & { hidden?: boolean };

export type ShopContent = {
  announcement: string;
  hero: { eyebrow: string; title: string; text: string; image: string; primaryButton: string; secondaryButton: string };
  contact: { phone: string; whatsapp: string; email: string; address: string; hours: string };
};

export type ShopData = {
  sections: Record<SectionKey, boolean>;
  occasions: Record<OccasionSlug, boolean>;
  payments: Record<PaymentMethod, boolean>;
  products: AdminProduct[];
  addons: ShopAddon[];
  delivery: DeliveryConfig;
  content: ShopContent;
  /** Page words, photos and lists: home, product page, info pages, footer, occasions. */
  site: SiteContent;
  reviews: ShopReview[];
  offers: Offer[];
};

export const sectionInfo: Record<SectionKey, { label: string; types: ProductType[]; description: string }> = {
  plants: { label: "Plants", types: ["plants"], description: "Indoor plants, the Plants menu link and the plants filter." },
};

// Phool Ghor is flowers only: cake combos and the cake add-on were removed. Browsers that saved
// shop data before then still hold them, so they are dropped when the data is read.
const removedProducts = new Set(["birthday-roses-cake", "anniversary-cake-roses", "ammu-chocolate-combo"]);
const removedAddons = new Set(["chocolate-cake-half"]);
const removedImages = /\/products\/(birthday-roses-cake|anniversary-cake-roses|chocolate-cake)\.jpg$/;
const isRemovedProduct = (product: { slug: string; type: string }) => removedProducts.has(product.slug) || product.type === "combos";

// Old default wording that mentioned cakes, swapped for the new defaults when found in saved data.
const replacedText: Record<string, string> = {
  "Hand-tied flowers, cakes and plants, delivered across Dhaka by our own riders since 2019.": "Hand-tied flowers and plants, delivered across Dhaka by our own riders since 2019.",
  "Pick a bouquet, a size and extras like cake or chocolates. Write your message and we hand-write it on our card.": "Pick a bouquet, a size and extras like a vase or chocolates. Write your message and we hand-write it on our card.",
  "Bright bouquets and flower-and-cake combos to make their day. Add a cake, balloons or a teddy at checkout.": "Bright, happy bouquets to make their day. Add balloons or a teddy at checkout.",
  "Celebrate the years together with roses, lilies and something sweet. Midnight delivery available.": "Celebrate the years together with roses, lilies and orchids. Midnight delivery available.",
};

/** Drop saved paths to the removed cake photos (so the default photo shows) and update old cake wording. */
function dropRemovedImages(value: unknown): unknown {
  if (typeof value === "string") return removedImages.test(value) ? undefined : (replacedText[value] ?? value);
  if (Array.isArray(value)) return value.map(dropRemovedImages).filter((item) => item !== undefined);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, dropRemovedImages(item)]).filter(([, item]) => item !== undefined));
  return value;
}

export const defaultShopData: ShopData = {
  sections: { plants: true },
  occasions: Object.fromEntries(occasions.map((o) => [o.slug, true])) as Record<OccasionSlug, boolean>,
  payments: { bkash: true, nagad: true, card: true, cod: true },
  products: seedProducts,
  addons: seedAddons.map((addon) => ({ ...addon, enabled: true })),
  delivery: defaultDelivery,
  content: {
    announcement: "Free delivery in Dhaka city on orders over ৳5,000",
    hero: {
      eyebrow: "Same-day delivery in Dhaka",
      title: "Fresh flowers, delivered today.",
      text: "Order by 2 pm and our florists hand-deliver it the same day.",
      image: "/images/hero-bouquet.jpg",
      primaryButton: "Shop flowers",
      secondaryButton: "Send today",
    },
    contact: {
      phone: "09612-345678",
      whatsapp: "+880 1700-000000",
      email: "hello@phoolghor.example",
      address: "Road 11, Banani, Dhaka",
      hours: "9 am – 10 pm, every day",
    },
  },
  site: defaultSiteContent,
  reviews: seedReviews,
  offers: defaultOffers,
};

const store = createStore<Partial<ShopData>>("phoolghor-shop-data", {});

// Saved data may be older than the current shape: fill gaps from the defaults.
const normalized = new WeakMap<object, ShopData>();
function normalize(raw: Partial<ShopData>): ShopData {
  const hit = normalized.get(raw);
  if (hit) return hit;
  const d = defaultShopData;
  const value: ShopData = {
    sections: { plants: raw.sections?.plants ?? d.sections.plants },
    occasions: { ...d.occasions, ...raw.occasions },
    payments: { ...d.payments, ...raw.payments },
    products: (raw.products ?? d.products).filter((product) => !isRemovedProduct(product)),
    // `section` was "cakesGifts" for gift extras; that switch is gone, so they follow their own toggle.
    addons: (raw.addons ?? d.addons).filter((addon) => !removedAddons.has(addon.id)).map(({ section, ...addon }) => (section === "plants" ? { ...addon, section } : addon)),
    delivery: { ...d.delivery, ...raw.delivery },
    content: {
      ...d.content,
      ...raw.content,
      hero: { ...d.content.hero, ...(dropRemovedImages(raw.content?.hero) as Partial<ShopContent["hero"]> | undefined) },
      contact: { ...d.content.contact, ...raw.content?.contact },
    },
    site: mergeContent(d.site, dropRemovedImages(raw.site)),
    reviews: (raw.reviews ?? d.reviews).filter((review) => !removedProducts.has(review.product)),
    offers: raw.offers ?? d.offers,
  };
  normalized.set(raw, value);
  return value;
}

/** Current shop data (server render and hydration see the defaults). */
export function useShopData() {
  const raw = store.use();
  return normalize(raw);
}

export const getShopData = () => normalize(store.get());

/** Save part of the shop data. Returns false if the browser storage is full. */
export function saveShopData(patch: Partial<ShopData>) {
  return store.set((current) => ({ ...current, ...patch }));
}

export const resetShopData = () => store.reset();

// ---------- Derived helpers ----------

export const sectionForType = (type: ProductType): SectionKey | undefined =>
  (Object.keys(sectionInfo) as SectionKey[]).find((key) => sectionInfo[key].types.includes(type));

export const isTypeEnabled = (type: ProductType, data: ShopData) => {
  const section = sectionForType(type);
  return section ? data.sections[section] : true;
};

/** Can this product be shown in the shop right now? (Sold-out products are shown, but can't be bought.) */
export const isListed = (product: AdminProduct, data: ShopData) => !product.hidden && isTypeEnabled(product.type, data);

export const visibleProducts = (data: ShopData) => data.products.filter((product) => isListed(product, data));

export const findProduct = (slug: string, data: ShopData) => data.products.find((product) => product.slug === slug);

export const enabledTypes = (data: ShopData) => productTypes.filter((type) => isTypeEnabled(type.slug, data));

/** An occasion with the admin's label, intro and photo. */
export const occasionFor = (slug: OccasionSlug, data: ShopData) => {
  const base = occasions.find((occasion) => occasion.slug === slug)!;
  return { ...base, ...data.site.occasions[slug] };
};

export const allOccasions = (data: ShopData) => occasions.map((occasion) => occasionFor(occasion.slug, data));

export const enabledOccasions = (data: ShopData) => allOccasions(data).filter((occasion) => data.occasions[occasion.slug]);

/** Price of one size after the best live offer. */
export const sizePricing = (product: AdminProduct, sizeId: string, data: ShopData) => {
  const size = product.sizes.find((item) => item.id === sizeId) ?? product.sizes[0];
  return priceSize(product, size, data.offers);
};

/** Lowest price after offers, for "from ৳…". */
export const fromPricingOf = (product: AdminProduct, data: ShopData) => fromPricing(product, data.offers);

export const visibleReviews = (data: ShopData) => data.reviews.filter((review) => !review.hidden);

/** Reviews for a product, topped up with other reviews so the section is never thin. */
export function reviewsForProduct(slug: string, data: ShopData) {
  const all = visibleReviews(data);
  const own = all.filter((review) => review.product === slug);
  return { own, shown: own.length >= 3 ? own : [...own, ...all.filter((review) => review.product !== slug)].slice(0, 4) };
}

export const enabledAddons = (data: ShopData) => data.addons.filter((addon) => addon.enabled && (!addon.section || data.sections[addon.section]));

export const findAddon = (id: string, data: ShopData) => data.addons.find((addon) => addon.id === id);

export const searchProducts = (query: string, data: ShopData) => visibleProducts(data).filter((product) => matchesQuery(product, query));

export function relatedFrom(product: Product, data: ShopData, count = 4) {
  return visibleProducts(data)
    .filter((other) => other.slug !== product.slug)
    .map((other) => ({
      other,
      score: (other.type === product.type ? 3 : 0) + other.occasions.filter((o) => product.occasions.includes(o)).length + other.popularity / 100,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(({ other }) => other);
}

/** Why a product can't be bought, or null if it can. */
export function unavailableReason(product: AdminProduct | undefined, data: ShopData) {
  if (!product || product.hidden) return "This item is no longer available.";
  const section = sectionForType(product.type);
  if (section && !data.sections[section]) return `${sectionInfo[section].label} are not available right now.`;
  if (product.soldOut) return "Sold out for now.";
  return null;
}

/** Memoised selector helper for components. */
export function useShopSelector<T>(select: (data: ShopData) => T) {
  const data = useShopData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => select(data), [data]);
}

// ---------- Admin writers ----------

/** Create or update a product. `previousSlug` is the slug it had before editing (for renames). */
export function saveProduct(product: AdminProduct, previousSlug?: string) {
  const { products } = getShopData();
  const key = previousSlug ?? product.slug;
  const exists = products.some((p) => p.slug === key);
  const next = exists ? products.map((p) => (p.slug === key ? product : p)) : [product, ...products];
  return saveShopData({ products: next });
}

export function setProductFlags(slug: string, patch: Pick<AdminProduct, "hidden" | "soldOut">) {
  const { products } = getShopData();
  return saveShopData({ products: products.map((p) => (p.slug === slug ? { ...p, ...patch } : p)) });
}

/** Only products added in the admin can be deleted; catalogue products can be hidden instead. */
export function deleteProduct(slug: string) {
  const { products } = getShopData();
  return saveShopData({ products: products.filter((p) => p.slug !== slug || !p.custom) });
}

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
