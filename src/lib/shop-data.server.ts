import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { adminDb, hasAdminCredentials } from "@/lib/firebase/admin";
import { normalize, type ShopData } from "@/lib/shop-model";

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

/** Uncached read, for pricing orders. */
export async function readShopDataRaw(): Promise<Partial<ShopData>> {
  const snap = await adminDb().doc(SHOP_DOC).get();
  return (snap.data() as Partial<ShopData> | undefined) ?? {};
}

export const readShopData = async (): Promise<ShopData> => normalize(await readShopDataRaw());
