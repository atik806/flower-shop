import type { Metadata } from "next";
import { Suspense } from "react";
import { products } from "@/lib/catalog";
import ShopView, { ShopSkeleton } from "./shop-view";

export const metadata: Metadata = {
  title: "Shop flowers, cakes & plants",
  description: "Browse roses, lilies, orchids, sunflowers, flower & cake combos and plants. Filter by occasion, colour and price. Same-day delivery in Dhaka.",
};

export default function ShopPage() {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <ShopView products={products} />
    </Suspense>
  );
}
