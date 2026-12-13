"use client";

import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/motion";
import PageIntro from "@/components/page-intro";
import { useShopData } from "@/lib/shop-data";

export default function AboutView() {
  const about = useShopData().site.about;
  const paragraphs = about.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <>
      <PageIntro eyebrow={about.eyebrow} title={about.title}>
        {about.intro}
      </PageIntro>
      <div className="mx-auto max-w-[1100px] space-y-20 px-5 py-16">
        <section className="grid items-center gap-10 md:grid-cols-2">
          <Reveal className="relative aspect-[4/5] overflow-hidden rounded-lg">
            <Image src={about.image} alt="" fill sizes="(min-width: 768px) 520px, 100vw" className="object-cover" />
          </Reveal>
          <Reveal delay={120}>
            <h2 className="display-font text-3xl font-bold text-ink">{about.heading}</h2>
            {paragraphs.map((paragraph, index) => (
              <p key={index} className="mt-4 text-[15px] leading-7 text-muted">
                {paragraph}
              </p>
            ))}
            <Link href="/shop" className="tap link-grow mt-6 inline-block text-xs font-bold uppercase tracking-widest text-rose-ink">Shop the collection →</Link>
          </Reveal>
        </section>
        {about.stats.length > 0 && (
          <section className="grid grid-cols-2 gap-6 border-y border-line py-12 md:grid-cols-4">
            {about.stats.map((stat, index) => (
              <Reveal key={index} delay={index * 90} className="text-center">
                <p className="display-font text-4xl font-bold text-rose-ink">{stat.value}</p>
                <p className="mt-2 text-xs text-subtle">{stat.label}</p>
              </Reveal>
            ))}
          </section>
        )}
        {about.note.trim() && <p className="text-center text-xs text-subtle">{about.note}</p>}
      </div>
    </>
  );
}
