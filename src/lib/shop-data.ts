"use client";

// Everything the admin panel controls, in one place.
// The data lives in Firestore (doc shop/data). The server reads it once (cached) and hands it to
// <ShopDataProvider>; pages read it with useShopData(). Admin saves update the page straight away
// and are written to Firestore through /api/admin/shop.

import { createContext, createElement, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { apiFetch } from "@/lib/firebase/fetch";
import { normalize, type AdminProduct, type ShopData } from "@/lib/shop-model";

export type { AdminProduct, PaymentMethod, SectionKey, ShopAddon, ShopContent, ShopData, ShopReview } from "@/lib/shop-model";
export {
  allOccasions,
  defaultShopData,
  enabledAddons,
  enabledOccasions,
  enabledTypes,
  findAddon,
  findProduct,
  forSale,
  hasStockedType,
  fromPricingOf,
  isListed,
  isTypeEnabled,
  normalize,
  occasionFor,
  relatedFrom,
  reviewsForProduct,
  saleSizes,
  searchProducts,
  stockedColours,
  stockedTypes,
  sectionForType,
  sectionInfo,
  sizeFor,
  sizePricing,
  slugify,
  unavailableReason,
  visibleProducts,
  visibleReviews,
} from "@/lib/shop-model";

let raw: Partial<ShopData> = {};
/** Set once the admin panel follows Firestore live; server copies are then ignored. */
let live = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getRaw = () => raw;

const ShopDataContext = createContext<Partial<ShopData> | null>(null);

/** Gives the server's copy of the shop data to every page below it. */
export function ShopDataProvider({ initial, children }: { initial: Partial<ShopData>; children: React.ReactNode }) {
  // Prime the browser copy before children render, so getShopData() matches what was server-rendered.
  useState(() => {
    if (typeof window !== "undefined") raw = initial;
    return null;
  });
  // A newer server copy (after the admin saved) replaces the browser copy.
  const seen = useRef(initial);
  useEffect(() => {
    if (initial === seen.current) return;
    seen.current = initial;
    if (live) return;
    raw = initial;
    emit();
  }, [initial]);
  return createElement(ShopDataContext.Provider, { value: initial }, children);
}

/** Current shop data. */
export function useShopData() {
  const fromServer = useContext(ShopDataContext);
  const value = useSyncExternalStore(subscribe, getRaw, () => fromServer ?? raw);
  return normalize(value);
}

export const getShopData = () => normalize(raw);

/** Replace the browser copy (the admin panel keeps it live from Firestore). */
export function setShopDataRaw(next: Partial<ShopData>) {
  live = true;
  raw = next;
  emit();
}

export const SAVE_ERROR_EVENT = "phoolghor:save-error";

/**
 * Save part of the shop data. The change shows at once; if the server refuses it is undone and a
 * SAVE_ERROR_EVENT is sent (the admin shell shows it). Returns true so callers can carry on.
 */
export function saveShopData(patch: Partial<ShopData>) {
  const before = raw;
  raw = { ...raw, ...patch };
  emit();
  void apiFetch("/api/admin/shop", { method: "PUT", json: { patch } }).then(({ ok, data }) => {
    if (ok) return;
    // Undo only the fields this save changed.
    const undo = Object.fromEntries(Object.keys(patch).map((key) => [key, before[key as keyof ShopData]]));
    raw = { ...raw, ...undo };
    emit();
    window.dispatchEvent(new CustomEvent(SAVE_ERROR_EVENT, { detail: (data as { error?: string }).error ?? "The change couldn't be saved." }));
  });
  return true;
}

/** Put every admin setting back to the original values. */
export async function resetShopData() {
  const { ok, data } = await apiFetch("/api/admin/shop", { method: "DELETE" });
  if (!ok) throw new Error((data as { error?: string }).error ?? "Reset failed");
  // The server keeps a closed shop closed.
  setShopDataRaw(raw.closure?.on ? { closure: raw.closure } : {});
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

/**
 * Delete a product for good (catalogue products too; "Reset everything" brings those back).
 * Offers that named it stop naming it; an offer left with no products is switched off.
 * Placed orders keep their own copy of the name and photo, so they still read properly.
 */
export function deleteProduct(slug: string) {
  const { products, offers } = getShopData();
  const patch: Partial<ShopData> = { products: products.filter((p) => p.slug !== slug) };
  if (offers.some((offer) => offer.products.includes(slug))) {
    patch.offers = offers.map((offer) => {
      if (!offer.products.includes(slug)) return offer;
      const left = offer.products.filter((s) => s !== slug);
      return { ...offer, products: left, enabled: offer.scope === "products" && left.length === 0 ? false : offer.enabled };
    });
  }
  return saveShopData(patch);
}
