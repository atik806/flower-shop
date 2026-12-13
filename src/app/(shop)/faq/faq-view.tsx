"use client";

import Link from "next/link";
import { AccordionItem } from "@/components/accordion";
import PageIntro from "@/components/page-intro";
import { useShopData } from "@/lib/shop-data";

export default function FaqView() {
  const faq = useShopData().site.faq;
  return (
    <>
      <PageIntro eyebrow={faq.eyebrow} title={faq.title}>
        {faq.intro}{" "}
        <Link href="/contact" className="tap font-semibold text-rose-ink">
          Contact us →
        </Link>
      </PageIntro>
      <div className="mx-auto max-w-[800px] space-y-12 px-5 py-16">
        {faq.groups.map((group, groupIndex) => (
          <section key={groupIndex}>
            <h2 className="display-font text-2xl font-bold text-ink">{group.title}</h2>
            <div className="mt-3 border-t border-line">
              {group.items.map((item, index) => (
                <AccordionItem key={index} title={item.q}>
                  <p className="whitespace-pre-line">{item.a}</p>
                </AccordionItem>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
