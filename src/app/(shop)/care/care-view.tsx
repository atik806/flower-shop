"use client";

import Image from "next/image";
import { Reveal } from "@/components/motion";
import PageIntro from "@/components/page-intro";
import { useShopData } from "@/lib/shop-data";

export default function CareView() {
  const care = useShopData().site.care;
  return (
    <>
      <PageIntro eyebrow={care.eyebrow} title={care.title}>
        {care.intro}
      </PageIntro>
      <div className="mx-auto max-w-[1100px] space-y-20 px-5 py-16">
        {care.tips.length > 0 && (
          <section>
            <h2 className="display-font text-3xl font-bold text-ink">{care.flowersTitle}</h2>
            <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {care.tips.map((tip, index) => (
                <Reveal as="li" key={index} delay={(index % 3) * 90} className="rounded-lg border border-line bg-surface p-6">
                  <span className="display-font text-3xl text-rose-ink">{String(index + 1).padStart(2, "0")}</span>
                  <h3 className="mt-3 font-bold text-ink">{tip.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{tip.text}</p>
                </Reveal>
              ))}
            </ol>
          </section>
        )}
        {care.plants.length > 0 && (
          <section>
            <h2 className="display-font text-3xl font-bold text-ink">{care.plantsTitle}</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {care.plants.map((plant, index) => (
                <Reveal key={index} delay={index * 100} className="overflow-hidden rounded-lg bg-cream">
                  <div className="relative aspect-[4/3]">
                    <Image src={plant.image} alt={plant.name} fill sizes="(min-width: 768px) 340px, 100vw" className="object-cover" />
                  </div>
                  <div className="p-6">
                    <h3 className="display-font text-xl font-bold text-ink">{plant.name}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted">{plant.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
