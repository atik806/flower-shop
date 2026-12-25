import type { Metadata } from "next";
import JsonLd from "@/components/json-ld";
import { breadcrumbLd, flowerWords, pageMeta, productListLd } from "@/lib/seo";
import { getShopDataRaw } from "@/lib/shop-data.server";
import { normalize, visibleProducts } from "@/lib/shop-model";
import ShopView from "./shop-view";

export async function generateMetadata(): Promise<Metadata> {
  const data = normalize(await getShopDataRaw());
  return pageMeta({
    title: "Buy Flowers Online in Dhaka: All Bouquets",
    description: `Browse ${flowerWords(data)}, hand-tied by our florists. Free message card with every order and same-day delivery in Dhaka.`,
    // Filtered addresses (?type=…, ?sort=…) all point search engines here.
    path: "/shop",
  });
}

export default async function ShopPage() {
  const products = visibleProducts(normalize(await getShopDataRaw())).sort((a, b) => b.popularity - a.popularity);
  return (
    <>
      <JsonLd graph={[breadcrumbLd([{ name: "All flowers", path: "/shop" }]), productListLd("All flowers", products)]} />
      <ShopView />
    </>
  );
}
