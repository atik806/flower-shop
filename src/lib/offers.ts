// Discount offers the admin runs: a percentage or a fixed taka amount off,
// for every product, some product types, or chosen products, optionally between two dates.

import type { Product, ProductType, Size } from "@/lib/catalog";
import { dhakaNow } from "@/lib/delivery";

export type Offer = {
  id: string;
  /** Shown to customers as the badge on product photos, e.g. "Eid offer". */
  name: string;
  kind: "percent" | "amount";
  /** Percent (1–90) or taka off each size. */
  value: number;
  scope: "all" | "types" | "products";
  types: ProductType[];
  products: string[];
  /** YYYY-MM-DD in Dhaka time; empty = no limit. */
  startDate: string;
  endDate: string;
  enabled: boolean;
};

export type OfferStatus = "live" | "scheduled" | "ended" | "off";

export const defaultOffers: Offer[] = [
  { id: "o-roses", name: "Rose week", kind: "percent", value: 20, scope: "types", types: ["roses"], products: [], startDate: "", endDate: "", enabled: true },
];

/**
 * The clock is read only when an offer has dates, so pages without dated
 * offers can still be pre-rendered (reading the time there is not allowed).
 */
export function offerStatus(offer: Offer, today?: string): OfferStatus {
  if (!offer.enabled) return "off";
  if (!offer.startDate && !offer.endDate) return "live";
  today ??= dhakaNow().date;
  if (offer.startDate && today < offer.startDate) return "scheduled";
  if (offer.endDate && today > offer.endDate) return "ended";
  return "live";
}

export const offerApplies = (offer: Offer, product: Pick<Product, "slug" | "type">) =>
  offer.scope === "all" || (offer.scope === "types" && offer.types.includes(product.type)) || (offer.scope === "products" && offer.products.includes(product.slug));

/** Price after one offer, never below ৳0. */
export function applyOffer(price: number, offer: Offer) {
  const off = offer.kind === "percent" ? Math.round((price * Math.min(Math.max(offer.value, 0), 100)) / 100) : Math.max(offer.value, 0);
  return Math.max(0, price - off);
}

export const offerText = (offer: Offer) => (offer.kind === "percent" ? `${offer.value}% off` : `৳${offer.value.toLocaleString("en-IN")} off`);

export type Pricing = { price: number; original: number; saving: number; offer?: Offer };

/** The best live offer for one size. */
export function priceSize(product: Pick<Product, "slug" | "type">, size: Pick<Size, "price">, offers: Offer[], today?: string): Pricing {
  let best: Pricing = { price: size.price, original: size.price, saving: 0 };
  for (const offer of offers) {
    if (offerStatus(offer, today) !== "live" || !offerApplies(offer, product)) continue;
    const price = applyOffer(size.price, offer);
    if (price < best.price) best = { price, original: size.price, saving: size.price - price, offer };
  }
  return best;
}

/** Cheapest size after offers, for "from ৳…" labels, sorting and price filters. */
export function fromPricing(product: Pick<Product, "slug" | "type" | "sizes">, offers: Offer[], today?: string): Pricing {
  return product.sizes.map((size) => priceSize(product, size, offers, today)).reduce((low, next) => (next.price < low.price ? next : low));
}

/** Biggest percentage saved across sizes, for the "−20%" badge. */
export function bestSavingPercent(product: Pick<Product, "slug" | "type" | "sizes">, offers: Offer[]) {
  return Math.max(0, ...product.sizes.map((size) => {
    const p = priceSize(product, size, offers);
    return p.original > 0 ? Math.round((p.saving / p.original) * 100) : 0;
  }));
}
