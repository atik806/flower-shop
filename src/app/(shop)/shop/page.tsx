import type { Metadata } from "next";
import { Suspense } from "react";
import ShopView, { ShopSkeleton } from "./shop-view";

export const metadata: Metadata = {
  title: "Shop flowers & plants",
  description: "Browse roses, lilies, orchids, sunflowers, gerberas, tulips and plants. Filter by occasion, colour and price. Same-day delivery in Dhaka.",
};

export default function ShopPage() {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <ShopView />
    </Suspense>
  );
}
