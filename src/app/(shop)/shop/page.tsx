import type { Metadata } from "next";
import JsonLd from "@/components/json-ld";
import { LandingLinks } from "@/components/shop-guide";
import { breadcrumbLd, flowerWords, pageMeta, productListLd } from "@/lib/seo";
import { getShopDataRaw } from "@/lib/shop-data.server";
import { normalize, visibleProducts } from "@/lib/shop-model";
import ShopView from "./shop-view";

export async function generateMetadata(): Promise<Metadata> {
  const data = normalize(await getShopDataRaw());
  return pageMeta({
    title: "Flowers in Dhaka: Buy Bouquets Online",
    description: `Browse ${flowerWords(data)}, hand-tied by our florists. Free message card with every order and same-day delivery in Dhaka.`,
    // Filtered addresses (?type=…, ?sort=…) all point search engines here.
    path: "/shop",
  });
}

export default async function ShopPage() {
  const data = normalize(await getShopDataRaw());
  const products = visibleProducts(data).sort((a, b) => b.popularity - a.popularity);
  return (
    <>
      <JsonLd graph={[breadcrumbLd([{ name: "All flowers", path: "/shop" }]), productListLd("All flowers", products)]} />
      <ShopView />
      {/* The filters above are buttons, which search engines can't follow: these are real links to each category. */}
      <section className="mx-auto max-w-[1240px] px-5 pb-20 lg:px-8">
        <div className="border-t border-line pt-10">
          <h2 className="display-font mb-8 text-2xl font-bold text-ink">Shop flowers by category</h2>
          <LandingLinks data={data} />
        </div>
      </section>
    </>
  );
}
