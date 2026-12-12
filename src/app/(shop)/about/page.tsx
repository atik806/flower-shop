import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/motion";
import PageIntro from "@/components/page-intro";

export const metadata: Metadata = {
  title: "Our story",
  description: "Phool Ghor is a Dhaka flower studio hand-tying bouquets every morning and delivering them with our own riders.",
};

const stats = [
  ["2019", "Studio opened in Banani"],
  ["14", "Florists and riders"],
  ["38k+", "Deliveries across Dhaka"],
  ["4.9★", "Average customer rating"],
];

export default function AboutPage() {
  return (
    <>
      <PageIntro eyebrow="Our story" title="A small studio with big feelings">
        Phool Ghor started with one florist, one motorbike and a belief that sending flowers in Dhaka should feel as good as receiving them.
      </PageIntro>
      <div className="mx-auto max-w-[1100px] space-y-20 px-5 py-16">
        <section className="grid items-center gap-10 md:grid-cols-2">
          <Reveal className="relative aspect-[4/5] overflow-hidden rounded-lg">
            <Image src="/products/garden-party.jpg" alt="A mixed bouquet being prepared in the studio" fill sizes="(min-width: 768px) 520px, 100vw" className="object-cover" />
          </Reveal>
          <Reveal delay={120}>
            <h2 className="display-font text-3xl font-bold text-ink">Fresh every morning</h2>
            <p className="mt-4 text-[15px] leading-7 text-muted">
              Our stems arrive before dawn: roses and gerberas from growers near Jashore and Savar, tulips and orchids flown in each week. Every bouquet is hand-tied to order, never pre-made, and checked by a second florist before it goes out.
            </p>
            <p className="mt-4 text-[15px] leading-7 text-muted">
              We use our own riders rather than courier services, so your flowers travel upright, cool and fast, and someone who cares hands them over.
            </p>
            <Link href="/shop" className="link-grow mt-6 inline-block text-xs font-bold uppercase tracking-widest text-rose-ink">Shop the collection →</Link>
          </Reveal>
        </section>
        <section className="grid grid-cols-2 gap-6 border-y border-line py-12 md:grid-cols-4">
          {stats.map(([value, label], index) => (
            <Reveal key={label} delay={index * 90} className="text-center">
              <p className="display-font text-4xl font-bold text-rose-ink">{value}</p>
              <p className="mt-2 text-xs text-subtle">{label}</p>
            </Reveal>
          ))}
        </section>
        <p className="text-center text-xs text-subtle">Phool Ghor is a demo storefront built by VibeFlow. Figures and contact details are illustrative.</p>
      </div>
    </>
  );
}
