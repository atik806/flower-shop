import type { Metadata } from "next";
import Link from "next/link";
import { AccordionItem } from "@/components/accordion";
import PageIntro from "@/components/page-intro";

export const metadata: Metadata = {
  title: "Help & FAQ",
  description: "Answers about same-day delivery, payment with bKash and Nagad, message cards, substitutions, refunds and sending flowers to Dhaka from abroad.",
};

const groups: { title: string; items: [string, string][] }[] = [
  {
    title: "Ordering & delivery",
    items: [
      ["What's the cut-off for same-day delivery?", "Order by 2 pm Dhaka time and choose a slot that starts at least 3 hours later. Some arrangements (marked “Next day”) are made to order and need a day's notice."],
      ["Can I choose an exact delivery time?", "You pick a 3-hour slot. If you need a specific time (a surprise at a restaurant, for example), add it to your order notes via WhatsApp and we'll do our best."],
      ["Do you deliver at midnight?", "Yes. The Midnight surprise slot (11:30 pm to 12:30 am) costs ৳300 extra and is available in Dhaka city."],
      ["What if the recipient isn't home?", "Our rider calls the recipient first and then you. We can leave it with a guard or neighbour with your permission, or re-deliver the same day."],
    ],
  },
  {
    title: "Payment",
    items: [
      ["Which payment methods do you accept?", "bKash, Nagad, Visa, Mastercard and Amex (including international cards), and cash on delivery in Dhaka city."],
      ["I live abroad. Can I order?", "Yes, many of our customers do. Pay by international card, and we'll keep you updated on WhatsApp with a photo before delivery."],
      ["Are prices inclusive of VAT?", "Yes. The price you see includes VAT. Delivery is added at checkout."],
    ],
  },
  {
    title: "Flowers & quality",
    items: [
      ["Will my bouquet look exactly like the photo?", "It will match the style, colours and size. Because flowers are seasonal, a stem may be replaced with one of equal or higher value."],
      ["How long will the flowers last?", "Most arrangements last 5–8 days with fresh water every two days. See our flower care guide."],
      ["What if I'm not happy?", "Send a photo within 24 hours of delivery. We'll replace the arrangement or refund you under our 7-day freshness promise."],
      ["Can I add a message?", "Every order includes a free message card, hand-written by our team. You can also send anonymously."],
    ],
  },
];

export default function FaqPage() {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: groups.flatMap((group) => group.items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }))),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }} />
      <PageIntro eyebrow="Help" title="Questions, answered">
        Can&apos;t find what you need? <Link href="/contact" className="font-semibold text-rose-ink">Contact us</Link>, we reply within the hour from 9 am to 10 pm.
      </PageIntro>
      <div className="mx-auto max-w-[800px] space-y-12 px-5 py-16">
        {groups.map((group) => (
          <section key={group.title}>
            <h2 className="display-font text-2xl font-bold text-ink">{group.title}</h2>
            <div className="mt-3 border-t border-line">
              {group.items.map(([q, a]) => (
                <AccordionItem key={q} title={q}>
                  <p>{a}</p>
                </AccordionItem>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
