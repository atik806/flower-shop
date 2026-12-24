import type { Metadata } from "next";
import JsonLd from "@/components/json-ld";
import { faqLd, pageMeta } from "@/lib/seo";
import { getShopDataRaw } from "@/lib/shop-data.server";
import { normalize } from "@/lib/shop-model";
import FaqView from "./faq-view";

export const metadata: Metadata = pageMeta({
  title: "Flower Delivery Questions & Answers",
  description: "Same-day cut-off, midnight delivery, payment, message cards, substitutions, refunds and sending flowers to Dhaka from abroad: your questions answered.",
  path: "/faq",
});

export default async function FaqPage() {
  return (
    <>
      <JsonLd graph={[faqLd(normalize(await getShopDataRaw()))]} />
      <FaqView />
    </>
  );
}
