import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { after } from "next/server";
import { adminDb, hasAdminCredentials } from "@/lib/firebase/admin";
import { priceSize, type Pricing } from "@/lib/offers";
import { findLanding, landingOpen, landingProducts } from "@/lib/landing";
import { findProduct, fromPricingOf, isListed, normalize, saleSizes, visibleProducts, type AdminProduct, type ShopData } from "@/lib/shop-model";

export const SHOP_DOC = "shop/data";
export const SHOP_TAG = "shop";

/**
 * The admin's saved shop data as stored (gaps are filled by `normalize`).
 * Cached until the admin saves (which revalidates the "shop" tag), so visitors cost no database reads.
 */
export async function getShopDataRaw(): Promise<Partial<ShopData>> {
  "use cache";
  cacheTag(SHOP_TAG);
  const result = await tryRead();
  // A failed read is only cached briefly so the shop doesn't stay on the default data.
  if (result.ok) cacheLife("max");
  else cacheLife("minutes");
  return result.data;
}

async function tryRead(): Promise<{ ok: boolean; data: Partial<ShopData> }> {
  if (!hasAdminCredentials()) return { ok: false, data: {} };
  try {
    const snap = await adminDb().doc(SHOP_DOC).get();
    return { ok: true, data: (snap.data() as Partial<ShopData> | undefined) ?? {} };
  } catch (error) {
    console.error("[shop-data] read failed", error);
    return { ok: false, data: {} };
  }
}

/** Longer than any page takes to rebuild. */
const SETTLE_MS = 4000;

/**
 * Call after saving the shop data: every page is rebuilt on its next visit. A page that was being
 * rebuilt during the save is stored afterwards with the old data and would keep it (a closed shop
 * would stay open there), so the pages are refreshed once more when those rebuilds are done.
 */
export function refreshShopPages() {
  revalidateTag(SHOP_TAG, { expire: 0 });
  after(async () => {
    await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
    revalidateTag(SHOP_TAG, { expire: 0 });
  });
}

/** Uncached read, for pricing orders. */
export async function readShopDataRaw(): Promise<Partial<ShopData>> {
  const snap = await adminDb().doc(SHOP_DOC).get();
  return (snap.data() as Partial<ShopData> | undefined) ?? {};
}

export const readShopData = async (): Promise<ShopData> => normalize(await readShopDataRaw());

/** An offer that starts or ends on a date: prices can then change without the admin saving anything. */
const hasDatedOffer = (data: ShopData) => data.offers.some((offer) => offer.enabled && (offer.startDate || offer.endDate));

export type LiveProduct = { product: AdminProduct; data: ShopData; prices: Pricing[] };

/**
 * A product as the shop sells it now, with each size's price after offers, or null if it's deleted
 * or hidden. Cached because an offer with dates reads the clock, which a pre-rendered page may only
 * do inside a cache; those prices are checked again every hour so search engines see the right one.
 */
export async function getLiveProduct(slug: string): Promise<LiveProduct | null> {
  "use cache";
  cacheTag(SHOP_TAG);
  const data = normalize(await getShopDataRaw());
  if (hasDatedOffer(data)) cacheLife("hours");
  else cacheLife("max");
  const product = findProduct(slug, data);
  if (!product || !isListed(product, data)) return null;
  return { product, data, prices: saleSizes(product, data).map((size) => priceSize(product, size, data.offers)) };
}

/** The shop data with its cheapest and dearest price today (0 when nothing is for sale). Cached for the same reason. */
export async function getShopPriceRange(): Promise<{ data: ShopData; lowest: number; highest: number }> {
  "use cache";
  cacheTag(SHOP_TAG);
  const data = normalize(await getShopDataRaw());
  if (hasDatedOffer(data)) cacheLife("hours");
  else cacheLife("max");
  const prices = visibleProducts(data).filter((product) => !product.soldOut).flatMap((product) => saleSizes(product, data).map((size) => priceSize(product, size, data.offers).price));
  return { data, lowest: prices.length ? Math.min(...prices) : 0, highest: prices.length ? Math.max(...prices) : 0 };
}

export type LandingData = { data: ShopData; items: { product: AdminProduct; price: number }[] };

/** A search page's products with today's prices, or null while it has nothing to show. Cached for the same reason. */
export async function getLandingData(slug: string): Promise<LandingData | null> {
  "use cache";
  cacheTag(SHOP_TAG);
  const data = normalize(await getShopDataRaw());
  if (hasDatedOffer(data)) cacheLife("hours");
  else cacheLife("max");
  const landing = findLanding(slug);
  if (!landing || !landingOpen(landing, data)) return null;
  return { data, items: landingProducts(landing, data).map((product) => ({ product, price: fromPricingOf(product, data).price })) };
}
