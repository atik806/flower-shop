import type { Metadata } from "next";
import { defaultSiteContent } from "@/lib/site-content";
import FaqView from "./faq-view";

export const metadata: Metadata = {
  title: "Help & FAQ",
  description: "Answers about same-day delivery, payment with bKash and Nagad, message cards, substitutions, refunds and sending flowers to Dhaka from abroad.",
};

export default function FaqPage() {
  // Search engines see the default answers; visitors see the admin's current ones.
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: defaultSiteContent.faq.groups.flatMap((group) => group.items.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }))),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }} />
      <FaqView />
    </>
  );
}
