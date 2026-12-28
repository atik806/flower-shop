import type { Metadata } from "next";
import { cutoffWords, feeWords, pageMeta } from "@/lib/seo";
import { getShopDataRaw } from "@/lib/shop-data.server";
import { normalize } from "@/lib/shop-model";
import Link from "next/link";
import { Reveal } from "@/components/motion";
import PageIntro from "@/components/page-intro";
import DeliveryDetails, { CutoffClock } from "./delivery-details";

/** The areas people search for most; only the ones the admin delivers to are named. */
const mainAreas = ["Gulshan", "Banani", "Dhanmondi", "Uttara", "Mirpur", "Bashundhara R/A"];

export async function generateMetadata(): Promise<Metadata> {
  const data = normalize(await getShopDataRaw());
  const areas = data.delivery.zones.flatMap((zone) => zone.areas);
  return pageMeta({
    title: "Flower Delivery in Dhaka: Areas, Times & Fees",
    description: `Flower delivery to ${mainAreas.filter((area) => areas.includes(area)).join(", ")} and more. ${feeWords(data)}. Order by ${cutoffWords(data)} for today.`,
    keywords: areas.flatMap((area) => [`flower delivery ${area.toLowerCase()}`, `flower shop in ${area.toLowerCase()}`]),
    path: "/delivery",
  });
}

/** Parts of an area people name when they look for a flower shop. Shown only while the admin delivers to that area. */
const areaGuide: { area: string; name: string; text: string }[] = [
  { area: "Uttara", name: "Uttara", text: "All sectors, and the streets around the airport." },
  { area: "Gulshan", name: "Gulshan", text: "Gulshan 1 and Gulshan 2, homes, offices and restaurants." },
  { area: "Banani", name: "Banani", text: "Including Road 11 and Banani DOHS." },
  { area: "Bashundhara R/A", name: "Bashundhara", text: "Every block of the residential area, and around Jamuna Future Park." },
  { area: "Dhanmondi", name: "Dhanmondi", text: "From Road 27 to Science Lab, and the hospitals in between." },
  { area: "Mirpur", name: "Mirpur", text: "Mirpur 1, 2, 10, 11 and 12, and Mirpur DOHS." },
  { area: "Mohammadpur", name: "Mohammadpur", text: "All of Mohammadpur, with Lalmatia next door." },
  { area: "Motijheel", name: "Motijheel", text: "Offices and banks: add the floor and a contact number." },
  { area: "Farmgate", name: "Farmgate", text: "Farmgate and Tejgaon, homes and offices." },
];

async function AreaGuide() {
  const data = normalize(await getShopDataRaw());
  const covered = data.delivery.zones.flatMap((zone) => zone.areas);
  const shown = areaGuide.filter(({ area }) => covered.includes(area));
  if (shown.length === 0) return null;
  return (
    <section>
      <h2 className="display-font text-3xl font-bold text-ink">Looking for a flower shop near you?</h2>
      <p className="mt-4 max-w-[640px] text-sm leading-7 text-muted">
        We are a delivery-only shop: we bring the flowers to you, so you can order from anywhere in the city. These are some of the places we deliver to.
      </p>
      <dl className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(({ area, name, text }) => (
          <div key={area}>
            <dt className="font-bold text-ink">Flower delivery in {name}</dt>
            <dd className="mt-1 text-sm leading-6 text-muted">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function DeliveryPage() {
  return (
    <>
      <PageIntro eyebrow="Delivery" title="How delivery works">
        Our own riders deliver every order across Dhaka, carrying flowers upright in cooled boxes. Order by <CutoffClock /> for delivery the same day.
      </PageIntro>
      <div className="mx-auto max-w-[1000px] space-y-16 px-5 py-16">
        <DeliveryDetails />

        <AreaGuide />

        <Reveal as="section" className="grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="display-font text-2xl font-bold text-ink">Substitutions</h2>
            <p className="mt-3 text-sm leading-7 text-muted">Flowers are seasonal. If a stem is unavailable, our florist replaces it with one of equal or higher value that keeps the colours and style of the arrangement. For big changes we call you first.</p>
          </div>
          <div>
            <h2 className="display-font text-2xl font-bold text-ink">If something isn&apos;t right</h2>
            <p className="mt-3 text-sm leading-7 text-muted">Our 7-day freshness promise means that if your flowers wilt early, or arrive damaged, send us a photo within 24 hours and we&apos;ll replace them or refund you. No forms, no fuss.</p>
          </div>
        </Reveal>

        <p className="text-sm text-muted">More questions? See the <Link href="/faq" className="tap font-semibold text-rose-ink">FAQ</Link> or <Link href="/contact" className="tap font-semibold text-rose-ink">contact us</Link>.</p>
      </div>
    </>
  );
}
