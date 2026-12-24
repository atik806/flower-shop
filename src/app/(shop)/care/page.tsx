import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import CareView from "./care-view";

export const metadata: Metadata = pageMeta({
  title: "Flower Care: How to Keep a Bouquet Fresh",
  description: "Simple tips to make your bouquet last longer in Dhaka's heat: trimming stems, water, light and reviving drooping roses, plus easy plant care guides.",
  path: "/care",
});

export default function CarePage() {
  return <CareView />;
}
