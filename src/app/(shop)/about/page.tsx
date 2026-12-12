import type { Metadata } from "next";
import AboutView from "./about-view";

export const metadata: Metadata = {
  title: "Our story",
  description: "Phool Ghor is a Dhaka flower studio hand-tying bouquets every morning and delivering them with our own riders.",
};

export default function AboutPage() {
  return <AboutView />;
}
