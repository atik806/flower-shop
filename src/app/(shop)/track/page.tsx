import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import TrackView from "./track-view";

export const metadata: Metadata = pageMeta({
  title: "Track Your Flower Delivery",
  description: "See where your Phool Ghor flowers are: enter your order number and the mobile number used for the order.",
  path: "/track",
});

export default function TrackPage() {
  return <TrackView />;
}
