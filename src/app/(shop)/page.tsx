import type { Metadata } from "next";
import JsonLd from "@/components/json-ld";
import ShopGuide from "@/components/shop-guide";
import { formatPrice } from "@/lib/addons";
import { cutoffWords, flowerWords, pageMeta, paymentWords, shopLd, SITE_NAME_BN } from "@/lib/seo";
import { getShopPriceRange } from "@/lib/shop-data.server";
import HomeView from "./home-view";

export async function generateMetadata(): Promise<Metadata> {
  const { data, lowest } = await getShopPriceRange();
  return pageMeta({
    title: "Online Flower Shop in Dhaka: Same-Day Delivery",
    description: `${SITE_NAME_BN}: fresh ${flowerWords(data)}${lowest ? ` from ${formatPrice(lowest)}` : ""}. Order by ${cutoffWords(data)} for same-day flower delivery in Dhaka. ${paymentWords(data)}.`,
    path: "/",
    languages: { en: "/", bn: "/bn" },
  });
}

export default async function HomePage() {
  const { data, lowest, highest } = await getShopPriceRange();
  return (
    <>
      <JsonLd graph={shopLd(data, lowest, highest)} />
      <HomeView />
      <ShopGuide data={data} lowest={lowest} highest={highest} />
    </>
  );
}
