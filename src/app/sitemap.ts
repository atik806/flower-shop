import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";
import { occasions } from "@/lib/catalog";
import { getShopDataRaw } from "@/lib/shop-data.server";
import { normalize, visibleProducts } from "@/lib/shop-model";

const BASE = siteUrl;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Products as the admin has them now: deleted and hidden ones are left out.
  const products = visibleProducts(normalize(await getShopDataRaw()));
  const pages = ["", "/shop", "/delivery", "/care", "/faq", "/contact", "/about", "/track"];
  return [
    ...pages.map((path) => ({ url: `${BASE}${path}`, changeFrequency: "weekly" as const, priority: path === "" ? 1 : 0.6 })),
    ...occasions.map((o) => ({ url: `${BASE}/occasions/${o.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${BASE}/product/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.7, ...(p.images[0]?.startsWith("/") ? { images: [`${BASE}${p.images[0]}`] } : {}) })),
  ];
}
