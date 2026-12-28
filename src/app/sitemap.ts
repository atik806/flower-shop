import type { MetadataRoute } from "next";
import { occasions } from "@/lib/catalog";
import { landingPath, openLandings } from "@/lib/landing";
import { absoluteUrl, linkableImages, occasionCanonical, occasionIndexable } from "@/lib/seo";
import { getShopDataRaw } from "@/lib/shop-data.server";
import { normalize, visibleProducts } from "@/lib/shop-model";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // As the admin has it now: deleted and hidden products, and switched-off occasions, are left out.
  const data = normalize(await getShopDataRaw());
  const pages = ["/", "/bn", "/shop", "/delivery", "/care", "/faq", "/contact", "/about", "/track"];
  return [
    ...pages.map((path) => ({ url: absoluteUrl(path) })),
    ...openLandings(data).map((landing) => ({ url: absoluteUrl(landingPath(landing)) })),
    // Occasions with a search page of their own (above) are covered by it.
    ...occasions.filter((occasion) => occasionIndexable(occasion.slug, data) && occasionCanonical(occasion.slug, data) === `/occasions/${occasion.slug}`).map((occasion) => ({ url: absoluteUrl(`/occasions/${occasion.slug}`) })),
    // Image addresses are written into the XML as they are, so "&" and friends must be encoded.
    ...visibleProducts(data).map((product) => ({ url: absoluteUrl(`/product/${product.slug}`), images: linkableImages(product.images).map((src) => encodeURI(absoluteUrl(src)).replace(/&/g, "&amp;")) })),
  ];
}
