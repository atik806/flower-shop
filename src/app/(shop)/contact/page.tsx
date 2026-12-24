import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getShopDataRaw } from "@/lib/shop-data.server";
import { normalize } from "@/lib/shop-model";
import PageIntro from "@/components/page-intro";
import ContactChannels from "./contact-channels";
import ContactForm from "./contact-form";

export async function generateMetadata(): Promise<Metadata> {
  const { phone, address, hours } = normalize(await getShopDataRaw()).content.contact;
  return pageMeta({
    title: "Contact Our Flower Shop in Dhaka",
    description: `Call or WhatsApp Phool Ghor about an order or a custom bouquet.${phone ? ` Phone ${phone}.` : ""}${hours ? ` Open ${hours}.` : ""}${address ? ` Studio: ${address}.` : ""}`,
    path: "/contact",
  });
}

export default function ContactPage() {
  return (
    <>
      <PageIntro eyebrow="Contact" title="We're here to help">
        Questions about an order, a custom arrangement or corporate flowers? Talk to a real florist.
      </PageIntro>
      <div className="mx-auto grid max-w-[1100px] gap-12 px-5 py-16 md:grid-cols-[0.9fr_1.1fr]">
        <ContactChannels />
        <ContactForm />
      </div>
    </>
  );
}
