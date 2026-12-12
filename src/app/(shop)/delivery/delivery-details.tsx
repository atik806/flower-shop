"use client";

import { CameraIcon, ClockIcon, PinIcon, TruckIcon } from "@/components/icons";
import { Reveal } from "@/components/motion";
import { formatPrice } from "@/lib/addons";
import { formatClock } from "@/lib/delivery";
import { useShopData } from "@/lib/shop-data";

export function CutoffClock() {
  return <>{formatClock(useShopData().delivery.cutoffMinutes)}</>;
}

/** Delivery promises, zones and slots, as set in the admin. */
export default function DeliveryDetails() {
  const cfg = useShopData().delivery;
  const cutoff = formatClock(cfg.cutoffMinutes);
  const leadHours = cfg.leadMinutes / 60;
  const lead = `${Number.isInteger(leadHours) ? leadHours : leadHours.toFixed(1)} hour${leadHours === 1 ? "" : "s"}`;
  return (
    <>
        <div className="grid gap-5 sm:grid-cols-3">
          {[
            { icon: ClockIcon, title: `${cutoff} cut-off`, text: `Order by ${cutoff} for same-day delivery. A slot must start at least ${lead} after you order.` },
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
                {cfg.zones.map((zone) => (
                  <tr key={zone.id}>
                    <td className="p-4 font-bold text-ink"><span className="flex items-center gap-2"><PinIcon size={16} className="text-rose-ink" />{zone.label}</span></td>
                    <td className="p-4 text-muted">{zone.areas.join(", ")}</td>
                    <td className="p-4 text-ink">{formatPrice(zone.fee)}{zone.freeOver && cfg.freeThreshold > 0 && <span className="block text-xs text-sage-ink">Free over {formatPrice(cfg.freeThreshold)}</span>}</td>
                    <td className="p-4 text-muted">{zone.cod ? "Yes · cash on delivery available" : "Yes · prepaid only"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>

        <Reveal as="section">
          <h2 className="display-font text-3xl font-bold text-ink">Time slots</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {cfg.slots.filter((slot) => slot.enabled).map((slot) => (
              <li key={slot.id} className="flex items-center justify-between rounded-md border border-line bg-surface px-5 py-4 text-sm">
                <span className="font-semibold text-ink">{slot.label}</span>
                <span className="text-subtle">{slot.surcharge ? `Delivery fee + ${formatPrice(slot.surcharge)}` : "Delivery fee only"}</span>
              </li>
            ))}
          </ul>
        </Reveal>

    </>
  );
}
