import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";
import { occasions, products } from "@/lib/catalog";

const BASE = siteUrl;

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/shop", "/delivery", "/care", "/faq", "/contact", "/about", "/track"];
  return [
    ...pages.map((path) => ({ url: `${BASE}${path}`, changeFrequency: "weekly" as const, priority: path === "" ? 1 : 0.6 })),
    ...occasions.map((o) => ({ url: `${BASE}/occasions/${o.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${BASE}/product/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.7, images: [`${BASE}${p.images[0]}`] })),
  ];
}
