import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import JsonLd from "@/components/json-ld";
import PageIntro from "@/components/page-intro";
import ProductCard from "@/components/product-card";
import { LandingLinks } from "@/components/shop-guide";
import { formatPrice } from "@/lib/addons";
import { findLanding, landings } from "@/lib/landing";
import { landingCopy, type LandingFacts } from "@/lib/landing-copy";
import { breadcrumbLd, cutoffWords, feeWords, midnightWords, pageMeta, paymentWords, productListLd } from "@/lib/seo";
import { getLandingData, type LandingData } from "@/lib/shop-data.server";
import { ShopSkeleton } from "../../shop/shop-view";

type Props = PageProps<"/flowers/[slug]">;

export function generateStaticParams() {
  return landings.map(({ slug }) => ({ slug }));
}

function factsOf({ data, items }: LandingData): LandingFacts {
  const prices = items.map((item) => item.price);
  const extra = data.delivery.slots.find((slot) => slot.id === "midnight" && slot.enabled)?.surcharge ?? 0;
  return {
    count: items.length,
    lowest: formatPrice(Math.min(...prices)),
    highest: formatPrice(Math.max(...prices)),
    cutoff: cutoffWords(data),
    pay: paymentWords(data),
    fees: feeWords(data),
    midnightExtra: extra > 0 ? formatPrice(extra) : "",
    midnightTime: midnightWords(data),
    bookableDays: data.delivery.bookableDays,
    address: data.content.contact.address.trim(),
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const live = await getLandingData(slug);
  if (!live) return { title: "Page not found", robots: { index: false } };
  const copy = landingCopy[slug];
  const photo = live.items[0].product;
  return pageMeta({
    title: copy.title,
    description: copy.description(factsOf(live)),
    path: `/flowers/${slug}`,
    image: { src: photo.images[0], alt: photo.name },
    keywords: copy.keywords,
  });
}

export default function LandingPage({ params }: Props) {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <LandingContent params={params} />
    </Suspense>
  );
}

async function LandingContent({ params }: { params: Props["params"] }) {
  const { slug } = await params;
  const landing = findLanding(slug);
  const live = await getLandingData(slug);
  if (!landing || !live) notFound();
  const copy = landingCopy[slug];
  const facts = factsOf(live);
  const guide = slug === "best-flower-shop-in-dhaka";
  // The guide is there to be read: a few favourites are enough.
  const products = live.items.map((item) => item.product).slice(0, guide ? 4 : undefined);
  const advice = (
    <section className="grid gap-10 md:grid-cols-2">
      {copy.sections(facts).map(({ title, text }) => (
        <div key={title}>
          <h2 className="display-font text-2xl font-bold text-ink">{title}</h2>
          <p className="mt-3 text-[15px] leading-7 text-muted">{text}</p>
        </div>
      ))}
    </section>
  );
  return (
    <>
      <JsonLd graph={[breadcrumbLd([{ name: "All flowers", path: "/shop" }, { name: landing.label, path: `/flowers/${slug}` }]), productListLd(copy.heading, products)]} />
      <PageIntro eyebrow="Phool Ghor, Dhaka" title={copy.heading}>
        <p>{copy.intro(facts)}</p>
        <p lang="bn" className="mt-3">{copy.bangla}</p>
      </PageIntro>
      <div className="mx-auto max-w-[1240px] space-y-16 px-5 pb-20 pt-12 lg:px-8">
        {slug === "flower-bouquet-price" && <PriceList items={live.items} />}
        {guide && <MarketOrOnline facts={facts} />}
        {guide && advice}
        <section aria-label={guide ? "Popular bouquets" : landing.label}>
          {guide && <h2 className="display-font mb-8 text-2xl font-bold text-ink">Popular bouquets from Phool Ghor</h2>}
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {products.map((product, index) => (
              <ProductCard key={product.slug} product={product} priority={index < 2} />
            ))}
          </div>
        </section>
        {!guide && advice}
        <section className="border-t border-line pt-10">
          <h2 className="display-font mb-8 text-2xl font-bold text-ink">More flowers in Dhaka</h2>
          <LandingLinks data={live.data} except={slug} />
          <p className="mt-10 text-sm text-muted">
            See <Link href="/shop" className="tap font-semibold text-rose-ink">all flowers</Link> or read <Link href="/faq" className="tap font-semibold text-rose-ink">common questions</Link>.
          </p>
        </section>
      </div>
    </>
  );
}

/** A fair comparison: the market really is the better choice for some people. */
function MarketOrOnline({ facts }: { facts: LandingFacts }) {
  const rows = [
    ["Best for", "Loose flowers, large quantities and choosing by hand", "Sending a finished bouquet to someone"],
    ["Price", "Changes daily, and you can bargain", `Fixed: ${facts.lowest === facts.highest ? facts.lowest : `${facts.lowest} to ${facts.highest}`}, wrapping and card included`],
    ["Delivery", "You carry the flowers, or arrange it with the stall", `To the door. Order by ${facts.cutoff} for today`],
    ["Seeing the flowers", "In person, before you pay", "A photo before the bouquet leaves"],
  ];
  return (
    <section>
      <h2 className="display-font text-2xl font-bold text-ink">Shahbag flower market or online delivery?</h2>
      <div className="mt-6 overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-left text-sm">
          <thead className="bg-cream text-[11px] uppercase tracking-widest text-subtle">
            <tr><th scope="col" className="p-4"><span className="sr-only">What to compare</span></th><th scope="col" className="p-4">Shahbag market</th><th scope="col" className="p-4">Phool Ghor</th></tr>
          </thead>
          <tbody className="divide-y divide-line bg-surface align-top text-muted">
            {rows.map(([name, market, online]) => (
              <tr key={name}><th scope="row" className="p-4 font-semibold text-ink">{name}</th><td className="p-4">{market}</td><td className="p-4">{online}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PriceList({ items }: { items: LandingData["items"] }) {
  return (
    <section>
      <h2 className="display-font text-2xl font-bold text-ink">Today&apos;s price list</h2>
      <div className="mt-6 overflow-hidden rounded-lg border border-line">
        <table className="w-full text-left text-sm">
          <thead className="bg-cream text-[11px] uppercase tracking-widest text-subtle">
            <tr><th className="p-4">Bouquet</th><th className="p-4 text-right">Price</th></tr>
          </thead>
          <tbody className="divide-y divide-line bg-surface">
            {[...items].sort((a, b) => a.price - b.price).map(({ product, price }) => (
              <tr key={product.slug}>
                <td className="p-4"><Link href={`/product/${product.slug}`} className="font-semibold text-ink hover:text-rose-ink">{product.name}</Link></td>
                <td className="whitespace-nowrap p-4 text-right text-ink">{formatPrice(price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
