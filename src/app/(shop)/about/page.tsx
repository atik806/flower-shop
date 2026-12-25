import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import AboutView from "./about-view";

export const metadata: Metadata = pageMeta({
  title: "Our Story: a Flower Studio in Dhaka",
  description: "Phool Ghor is a Dhaka flower studio hand-tying bouquets every morning and delivering them across the city with our own riders.",
  path: "/about",
});

export default function AboutPage() {
  return <AboutView />;
}
