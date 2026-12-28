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
    keywords: areas.map((area) => `flower delivery ${area.toLowerCase()}`),
    path: "/delivery",
  });
}

export default function DeliveryPage() {
  return (
    <>
      <PageIntro eyebrow="Delivery" title="How delivery works">
        Our own riders deliver every order across Dhaka, carrying flowers upright in cooled boxes. Order by <CutoffClock /> for delivery the same day.
      </PageIntro>
      <div className="mx-auto max-w-[1000px] space-y-16 px-5 py-16">
        <DeliveryDetails />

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
