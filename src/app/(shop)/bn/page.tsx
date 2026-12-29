import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/json-ld";
import ProductCard from "@/components/product-card";
import { formatPrice } from "@/lib/addons";
import { phoneLink, whatsappLink } from "@/lib/contact-links";
import { landingPath, openLandings } from "@/lib/landing";
import { breadcrumbLd, pageMeta, SITE_NAME_BN } from "@/lib/seo";
import { getShopPriceRange } from "@/lib/shop-data.server";
import { visibleProducts, type ShopData } from "@/lib/shop-model";

const digits = "০১২৩৪৫৬৭৮৯";
const bn = (value: string | number) => String(value).replace(/\d/g, (digit) => digits[Number(digit)]);
const taka = (price: number) => bn(formatPrice(price));

/** 840 → "দুপুর ২টা" */
function clockBn(minutes: number) {
  const hour = Math.floor(minutes / 60) % 24;
  const part = hour < 4 ? "রাত" : hour < 6 ? "ভোর" : hour < 12 ? "সকাল" : hour < 15 ? "দুপুর" : hour < 18 ? "বিকেল" : hour < 20 ? "সন্ধ্যা" : "রাত";
  const rest = minutes % 60;
  return `${part} ${bn(hour % 12 || 12)}${rest ? `:${bn(String(rest).padStart(2, "0"))}` : "টা"}`;
}

/** "দুপুর ২টার মধ্যে": by this time. */
const byClockBn = (minutes: number) => `${clockBn(minutes)}${minutes % 60 ? "-এর" : "র"} মধ্যে`;

const payBn = (data: ShopData) =>
  [data.payments.bkash && "বিকাশ", data.payments.nagad && "নগদ", data.payments.card && "কার্ড", data.payments.cod && "ক্যাশ অন ডেলিভারি"].filter(Boolean).join(" বা ");

const zoneBn: Record<string, string> = { central: "ঢাকা শহর", outer: "বৃহত্তর ঢাকা" };

const areaBn: Record<string, string> = {
  Gulshan: "গুলশান", Banani: "বনানী", Baridhara: "বারিধারা", "Bashundhara R/A": "বসুন্ধরা আ/এ", Dhanmondi: "ধানমন্ডি", Lalmatia: "লালমাটিয়া", Mohammadpur: "মোহাম্মদপুর",
  Mirpur: "মিরপুর", Uttara: "উত্তরা", Badda: "বাড্ডা", Rampura: "রামপুরা", Khilgaon: "খিলগাঁও", Tejgaon: "তেজগাঁও", Mohakhali: "মহাখালী", Farmgate: "ফার্মগেট", Motijheel: "মতিঝিল",
  Paltan: "পল্টন", "Old Dhaka": "পুরান ঢাকা", Shantinagar: "শান্তিনগর", Malibagh: "মালিবাগ", Savar: "সাভার", Ashulia: "আশুলিয়া", Tongi: "টঙ্গী", Gazipur: "গাজীপুর",
  Keraniganj: "কেরানীগঞ্জ", Narayanganj: "নারায়ণগঞ্জ",
};

const landingBn: Record<string, string> = {
  "mixed-flower-bouquets": "মিক্সড ফুলের তোড়া", "red-flower-bouquets": "লাল ফুলের তোড়া", "pink-flower-bouquets": "গোলাপি ফুলের তোড়া", "white-flower-bouquets": "সাদা ফুলের তোড়া",
  "rose-bouquets": "গোলাপ ফুলের তোড়া", "lily-bouquets": "লিলি ফুলের তোড়া", "gerbera-bouquets": "জারবেরা ফুলের তোড়া", "chrysanthemum-bouquets": "চন্দ্রমল্লিকা ফুলের তোড়া",
  "flower-bag-bouquets": "ব্যাগে সাজানো ফুল", "birthday-flowers": "জন্মদিনের ফুল", "anniversary-flowers": "বিবাহবার্ষিকীর ফুল", "valentines-day-flowers": "ভালোবাসা দিবসের ফুল",
  "mothers-day-flowers": "আম্মুর জন্য ফুল", "congratulations-flowers": "অভিনন্দনের ফুল", "get-well-soon-flowers": "অসুস্থ প্রিয়জনের জন্য ফুল", "midnight-flower-delivery": "রাত ১২টায় ফুল ডেলিভারি",
  "flower-bouquet-price": "ফুলের তোড়ার দাম", "best-flower-shop-in-dhaka": "ভালো ফুলের দোকান চেনার উপায়",
};

export async function generateMetadata(): Promise<Metadata> {
  const { data, lowest } = await getShopPriceRange();
  return pageMeta({
    title: "ফুলের দোকান ঢাকা: অনলাইনে ফুল ডেলিভারি",
    description: `${SITE_NAME_BN}: ঢাকার অনলাইন ফুলের দোকান।${lowest ? ` তাজা ফুলের তোড়া ${taka(lowest)} থেকে।` : ""} ${byClockBn(data.delivery.cutoffMinutes)} অর্ডার করলে আজই ডেলিভারি।`,
    path: "/bn",
    languages: { en: "/", bn: "/bn" },
    locale: "bn_BD",
  });
}

export default async function BanglaPage() {
  const { data, lowest, highest } = await getShopPriceRange();
  const products = visibleProducts(data).filter((product) => !product.soldOut && product.type !== "plants").sort((a, b) => b.popularity - a.popularity).slice(0, 8);
  const { phone, whatsapp } = data.content.contact;
  const midnight = data.delivery.slots.find((slot) => slot.id === "midnight" && slot.enabled);
  const cutoff = byClockBn(data.delivery.cutoffMinutes);
  const questions = [
    ...(lowest > 0 ? [{ q: "ঢাকায় ফুলের তোড়ার দাম কত?", a: `আমাদের ফুলের তোড়ার দাম ${lowest === highest ? taka(lowest) : `${taka(lowest)} থেকে ${taka(highest)}`}। দামের মধ্যে র‍্যাপিং ও আপনার বার্তা লেখা কার্ড আছে, ডেলিভারি চার্জ আলাদা।` }] : []),
    { q: "আজই কি ফুল ডেলিভারি পাওয়া যাবে?", a: `হ্যাঁ। ${cutoff} অর্ডার করলে ঢাকায় একই দিনে ফুল পৌঁছে দিই।` },
    ...(midnight ? [{ q: "রাত ১২টায় ফুল পাঠানো যায়?", a: `যায়। চেকআউটে মিডনাইট স্লট বেছে নিন।${midnight.surcharge > 0 ? ` এর জন্য ডেলিভারি চার্জের সাথে ${taka(midnight.surcharge)} যোগ হবে।` : ""} এই সুবিধা শুধু ঢাকা শহরের জন্য।` }] : []),
    { q: "কীভাবে টাকা দেব?", a: `${payBn(data)}, যেভাবে সুবিধা হয়।` },
  ];
  return (
    <div lang="bn">
      <JsonLd graph={[breadcrumbLd([{ name: "ফুলের দোকান ঢাকা", path: "/bn" }])]} />
      <div className="hero-glow">
        <div className="mx-auto max-w-[900px] px-5 py-16 text-center sm:py-20">
          <p className="text-sm font-bold text-rose-ink">{SITE_NAME_BN} (Phool Ghor)</p>
          <h1 className="mt-3 text-3xl font-bold leading-snug text-ink sm:text-5xl sm:leading-snug">ঢাকার অনলাইন ফুলের দোকান</h1>
          <p className="mx-auto mt-5 max-w-[600px] text-base leading-8 text-muted">
            তাজা ফুলের তোড়া অর্ডার করুন ঘরে বসে। {cutoff} অর্ডার করলে আজই পৌঁছে যাবে ঢাকার ঠিকানায়, সাথে আপনার বার্তা লেখা কার্ড।
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-5">
            <Link href="/shop" className="press bg-rose px-7 py-4 text-sm font-bold text-white hover:bg-rose-dark">সব ফুল দেখুন</Link>
            {whatsapp ? (
              <a href={whatsappLink(whatsapp)} target="_blank" rel="noopener noreferrer" className="tap text-sm font-bold text-rose-ink">হোয়াটসঅ্যাপে অর্ডার করুন</a>
            ) : phone ? (
              <a href={phoneLink(phone)} className="tap text-sm font-bold text-rose-ink">ফোন করুন: {bn(phone)}</a>
            ) : null}
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[1240px] space-y-16 px-5 pb-20 pt-12 lg:px-8">
        {products.length > 0 && (
          <section>
            <h2 className="text-2xl font-bold text-ink sm:text-3xl">আমাদের ফুলের তোড়া</h2>
            <div lang="en" className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
          </section>
        )}
        <section>
          <h2 className="text-2xl font-bold text-ink sm:text-3xl">কোন ফুল খুঁজছেন?</h2>
          <ul className="mt-6 flex flex-wrap gap-3">
            {openLandings(data).map((landing) => (
              <li key={landing.slug}>
                <Link href={landingPath(landing)} className="press block rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:border-rose-ink hover:text-rose-ink">
                  {landingBn[landing.slug] ?? landing.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-ink sm:text-3xl">কোথায় কোথায় ফুল ডেলিভারি দিই</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {data.delivery.zones.map((zone) => (
              <div key={zone.id} className="rounded-lg border border-line bg-surface p-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-bold text-ink">{zoneBn[zone.id] ?? zone.label}</h3>
                  <span className="rounded-full bg-blush px-3 py-1 text-xs font-bold text-rose-ink">{taka(zone.fee)}</span>
                </div>
                <p className="mt-4 text-sm leading-7 text-muted">{zone.areas.map((area) => areaBn[area] ?? area).join(", ")}</p>
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-ink sm:text-3xl">সাধারণ প্রশ্ন</h2>
          <dl className="mt-6 divide-y divide-line border-y border-line">
            {questions.map(({ q, a }) => (
              <div key={q} className="py-5">
                <dt className="font-bold text-ink">{q}</dt>
                <dd className="mt-2 text-sm leading-7 text-muted">{a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
