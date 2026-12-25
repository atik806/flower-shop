import type { Metadata } from "next";
import JsonLd from "@/components/json-ld";
import { formatPrice } from "@/lib/addons";
import { cutoffWords, flowerWords, pageMeta, paymentWords, shopLd } from "@/lib/seo";
import { getShopPriceRange } from "@/lib/shop-data.server";
import HomeView from "./home-view";

export async function generateMetadata(): Promise<Metadata> {
  const { data, lowest } = await getShopPriceRange();
  return pageMeta({
    title: "Same-Day Flower Delivery in Dhaka",
    description: `Order ${flowerWords(data)} online${lowest ? ` from ${formatPrice(lowest)}` : ""}. Same-day delivery across Dhaka when you order by ${cutoffWords(data)}. Pay by ${paymentWords(data)}.`,
    path: "/",
  });
}

export default async function HomePage() {
  const { data, lowest, highest } = await getShopPriceRange();
  return (
    <>
      <JsonLd graph={shopLd(data, lowest, highest)} />
      <HomeView />
    </>
  );
}
