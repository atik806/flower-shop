import type { Metadata } from "next";
import Link from "next/link";
import { CameraIcon, ClockIcon, PinIcon, TruckIcon } from "@/components/icons";
import { Reveal } from "@/components/motion";
import PageIntro from "@/components/page-intro";
import { formatPrice } from "@/lib/addons";
import { FREE_DELIVERY_THRESHOLD, slots, zones } from "@/lib/delivery";

export const metadata: Metadata = {
  title: "Delivery information",
  description: "Same-day flower delivery across Dhaka when you order by 2 pm. Delivery areas, fees, time slots and midnight delivery.",
};

export default function DeliveryPage() {
  return (
    <>
      <PageIntro eyebrow="Delivery" title="How delivery works">
        Our own riders deliver every order across Dhaka, carrying flowers upright in cooled boxes. Order by 2 pm for delivery the same day.
      </PageIntro>
      <div className="mx-auto max-w-[1000px] space-y-16 px-5 py-16">
        <div className="grid gap-5 sm:grid-cols-3">
          {[
            { icon: ClockIcon, title: "2 pm cut-off", text: "Order by 2 pm for same-day delivery. A slot must start at least 3 hours after you order." },
            { icon: CameraIcon, title: "Photo before delivery", text: "We WhatsApp you a photo of your arrangement before it leaves the studio." },
            { icon: TruckIcon, title: "We call ahead", text: "The rider calls the recipient 15–30 minutes before arriving. If nobody answers, we call you." },
          ].map(({ icon: Icon, title, text }, index) => (
            <Reveal key={title} delay={index * 100} className="rounded-lg border border-line bg-surface p-6">
              <Icon size={24} className="text-rose-ink" />
              <h2 className="mt-4 font-bold text-ink">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
            </Reveal>
          ))}
        </div>

        <Reveal as="section">
          <h2 className="display-font text-3xl font-bold text-ink">Areas &amp; fees</h2>
          <div className="mt-6 overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-cream text-[11px] uppercase tracking-widest text-subtle">
                <tr><th className="p-4">Zone</th><th className="p-4">Areas</th><th className="p-4">Fee</th><th className="p-4">Same day</th></tr>
              </thead>
              <tbody className="divide-y divide-line bg-surface">
                {zones.map((zone) => (
                  <tr key={zone.id}>
                    <td className="p-4 font-bold text-ink"><span className="flex items-center gap-2"><PinIcon size={16} className="text-rose-ink" />{zone.label}</span></td>
                    <td className="p-4 text-muted">{zone.areas.join(", ")}</td>
                    <td className="p-4 text-ink">{formatPrice(zone.fee)}{zone.id === "central" && <span className="block text-xs text-sage-ink">Free over {formatPrice(FREE_DELIVERY_THRESHOLD)}</span>}</td>
                    <td className="p-4 text-muted">{zone.id === "central" ? "Yes" : "Afternoon slots, prepaid only"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>

        <Reveal as="section">
          <h2 className="display-font text-3xl font-bold text-ink">Time slots</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {slots.map((slot) => (
              <li key={slot.id} className="flex items-center justify-between rounded-md border border-line bg-surface px-5 py-4 text-sm">
                <span className="font-semibold text-ink">{slot.label}</span>
                <span className="text-subtle">{slot.surcharge ? `+${formatPrice(slot.surcharge)}` : "No extra charge"}</span>
              </li>
            ))}
          </ul>
        </Reveal>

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

        <p className="text-sm text-muted">More questions? See the <Link href="/faq" className="font-semibold text-rose-ink">FAQ</Link> or <Link href="/contact" className="font-semibold text-rose-ink">contact us</Link>.</p>
      </div>
    </>
  );
}
