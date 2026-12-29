import Link from "next/link";
import { Reveal } from "@/components/motion";
import { formatPrice } from "@/lib/addons";
import { landingPath, openLandings, type LandingGroup } from "@/lib/landing";
import { cutoffWords, feeWords, flowerWords, midnightWords, paymentWords, SITE_NAME_BN } from "@/lib/seo";
import type { ShopData } from "@/lib/shop-model";

const groups: { id: LandingGroup; title: string }[] = [
  { id: "flower", title: "By flower" },
  { id: "colour", title: "By colour" },
  { id: "occasion", title: "By occasion" },
  { id: "service", title: "Good to know" },
];

/** Links to the search pages, for the bottom of the home page and of the search pages themselves. */
export function LandingLinks({ data, except }: { data: ShopData; except?: string }) {
  const open = openLandings(data).filter((landing) => landing.slug !== except);
  return (
    <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
      {groups.map(({ id, title }) => {
        const links = open.filter((landing) => landing.group === id);
        if (links.length === 0 && id !== "service") return null;
        return (
          <div key={id}>
            <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-ink">{title}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              {links.map((landing) => (
                <li key={landing.slug}>
                  <Link href={landingPath(landing)} className="tap link-grow hover:text-rose-ink">{landing.label}</Link>
                </li>
              ))}
              {id === "service" && (
                <>
                  <li><Link href="/delivery" className="tap link-grow hover:text-rose-ink">Delivery areas &amp; fees</Link></li>
                  <li><Link href="/bn" lang="bn" className="tap link-grow hover:text-rose-ink">বাংলায় দেখুন</Link></li>
                </>
              )}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/** Says in plain words what the shop is and where it delivers: the part of the home page search engines quote. */
export default function ShopGuide({ data, lowest, highest }: { data: ShopData; lowest: number; highest: number }) {
  const midnight = midnightWords(data);
  const questions: { q: string; a: string; link?: { href: string; text: string } }[] = [
    ...(lowest > 0 ? [{ q: "How much does a flower bouquet cost in Dhaka?", a: `Our bouquets cost ${lowest === highest ? formatPrice(lowest) : `${formatPrice(lowest)} to ${formatPrice(highest)}`}, with wrapping and a message card included. Delivery: ${feeWords(data)}.` }] : []),
    {
      q: "Which is the best flower shop in Dhaka?",
      a: "It depends on what you need. To choose loose flowers by hand and bargain, go to Shahbag flower market. To send a finished bouquet to someone's door, an online flower shop like Phool Ghor is easier.",
      link: { href: "/flowers/best-flower-shop-in-dhaka", text: "How to choose a flower shop" },
    },
    { q: "Can I get flowers delivered today?", a: `Yes. Order by ${cutoffWords(data)} and we deliver in Dhaka the same day.${midnight ? ` There is also a midnight slot, ${midnight}, in Dhaka city.` : ""}` },
    { q: "How do I pay?", a: `Pay by ${paymentWords(data)}. ${data.payments.cod ? "Cash on delivery is for the areas marked on our delivery page." : ""}`.trim() },
  ];
  return (
    <section className="border-t border-line bg-paper py-20">
      <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 className="display-font text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">Your online flower shop in Dhaka</h2>
            <p className="mt-5 text-[15px] leading-7 text-muted">
              Phool Ghor (<span lang="bn">{SITE_NAME_BN}</span>) is a flower shop (fuler dokan) in Dhaka, Bangladesh, for anyone who wants to send fresh flowers in Dhaka without going to the market. We make bouquets (fuler tora) with {flowerWords(data)} and deliver them to homes, offices and hospitals across the city.
              {" "}We are a delivery-only shop: order online, by phone or on WhatsApp, and we bring the flowers to you.
            </p>
            <p lang="bn" className="mt-4 text-[15px] leading-8 text-muted">
              ঢাকায় অনলাইনে ফুল কিনতে চান? ফুল ঘর একটি অনলাইন ফুলের দোকান। পছন্দের ফুলের তোড়া বেছে নিন, আমরা পৌঁছে দেব আপনার প্রিয়জনের ঠিকানায়।{" "}
              <Link href="/bn" className="tap font-semibold text-rose-ink">বাংলায় বিস্তারিত →</Link>
            </p>
          </Reveal>
          <Reveal delay={120}>
            <dl className="divide-y divide-line border-y border-line">
              {questions.map(({ q, a, link }) => (
                <div key={q} className="py-5">
                  <dt className="font-bold text-ink">{q}</dt>
                  <dd className="mt-2 text-sm leading-6 text-muted">
                    {a}
                    {link && <> <Link href={link.href} className="tap font-semibold text-rose-ink">{link.text} →</Link></>}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
        <div className="mt-14 border-t border-line pt-10">
          <LandingLinks data={data} />
        </div>
      </div>
    </section>
  );
}
