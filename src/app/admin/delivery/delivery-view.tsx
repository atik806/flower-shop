"use client";

import { useState } from "react";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { formatClock, type DeliveryConfig, type Zone } from "@/lib/delivery";
import { saveShopData, sectionInfo, useShopData, type ShopAddon } from "@/lib/shop-data";
import { toast } from "@/lib/shop-state";
import { Button, Card, Field, inputClass, PageHeader, Switch } from "../ui";

const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const fromTime = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
const num = (value: string) => Math.max(0, Math.round(Number(value) || 0));

export default function DeliveryView() {
  const data = useShopData();
  const [cfg, setCfg] = useState<DeliveryConfig>(data.delivery);
  const [addons, setAddons] = useState<ShopAddon[]>(data.addons);
  const [errors, setErrors] = useState<string[]>([]);
  const dirty = JSON.stringify(cfg) !== JSON.stringify(data.delivery) || JSON.stringify(addons) !== JSON.stringify(data.addons);

  const setZone = (index: number, patch: Partial<Zone>) => setCfg((c) => ({ ...c, zones: c.zones.map((z, i) => (i === index ? { ...z, ...patch } : z)) }));
  const setAddon = (id: string, patch: Partial<ShopAddon>) => setAddons((list) => list.map((a) => (a.id === id ? { ...a, ...patch } : a)));

  const validate = () => {
    const e: string[] = [];
    if (cfg.zones.length === 0) e.push("Add at least one delivery zone.");
    cfg.zones.forEach((z) => {
      if (!z.label.trim()) e.push("Every zone needs a name.");
      if (z.areas.length === 0) e.push(`${z.label || "A zone"} needs at least one area.`);
    });
    const areas = cfg.zones.flatMap((z) => z.areas.map((a) => a.toLowerCase()));
    const dupes = areas.filter((a, i) => areas.indexOf(a) !== i);
    if (dupes.length) e.push(`These areas are in more than one zone: ${[...new Set(dupes)].join(", ")}.`);
    if (!cfg.slots.some((s) => s.enabled)) e.push("Keep at least one time slot on.");
    if (cfg.cutoffMinutes < 6 * 60 || cfg.cutoffMinutes > 22 * 60) e.push("Set the same-day cut-off between 6 am and 10 pm.");
    if (addons.some((a) => !a.name.trim() || !(a.price > 0))) e.push("Every add-on needs a name and a price above 0.");
    return [...new Set(e)];
  };

  const save = () => {
    const e = validate();
    setErrors(e);
    if (e.length) return;
    saveShopData({ delivery: { ...cfg, zones: cfg.zones.map((z) => ({ ...z, label: z.label.trim() })) }, addons });
    toast("Delivery settings saved", `Cut-off ${formatClock(cfg.cutoffMinutes)} · checkout and product pages updated.`);
  };

  return (
    <>
      <PageHeader
        title="Delivery & add-ons"
        text="Zones, fees, time slots and the same-day cut-off, plus the extras customers can add."
        actions={
          <>
            {dirty && (
              <Button
                variant="ghost"
                onClick={() => {
                  setCfg(data.delivery);
                  setAddons(data.addons);
                  setErrors([]);
                }}
              >
                Discard
              </Button>
            )}
            <Button onClick={save} disabled={!dirty}>
              Save changes
            </Button>
          </>
        }
      />

      {errors.length > 0 && (
        <div role="alert" className="mb-6 rounded-lg border border-rose-ink/30 bg-blush-soft p-4 text-sm text-ink">
          <ul className="list-disc space-y-1 pl-5">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-6">
        <Card title="Same-day rules">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Same-day cut-off" hint={`Orders after ${formatClock(cfg.cutoffMinutes)} go to the next day`}>
              <input type="time" value={toTime(cfg.cutoffMinutes)} onChange={(e) => setCfg({ ...cfg, cutoffMinutes: fromTime(e.target.value) })} className={inputClass} />
            </Field>
            <Field label="Notice needed (hours)" hint="A slot must start this long after ordering">
              <input type="number" min={0} max={12} step={0.5} value={cfg.leadMinutes / 60} onChange={(e) => setCfg({ ...cfg, leadMinutes: Math.round(Number(e.target.value) * 60) || 0 })} className={inputClass} />
            </Field>
            <Field label="Free delivery from (৳)" hint="0 turns free delivery off">
              <input type="number" min={0} step={100} value={cfg.freeThreshold} onChange={(e) => setCfg({ ...cfg, freeThreshold: num(e.target.value) })} className={inputClass} />
            </Field>
            <Field label="Book ahead (days)">
              <input type="number" min={3} max={60} value={cfg.bookableDays} onChange={(e) => setCfg({ ...cfg, bookableDays: Math.min(60, Math.max(3, num(e.target.value))) })} className={inputClass} />
            </Field>
          </div>
        </Card>

        <Card
          title="Zones & fees"
          text="Areas are what customers pick at checkout. Separate them with commas."
          actions={
            <Button variant="ghost" onClick={() => setCfg({ ...cfg, zones: [...cfg.zones, { id: `zone-${Date.now().toString(36)}`, label: "New zone", areas: [], fee: 200, cod: false, freeOver: false }] })}>
              <PlusIcon size={14} /> Add zone
            </Button>
          }
        >
          <div className="space-y-4">
            {cfg.zones.map((zone, index) => (
              <div key={zone.id} className="rounded-md border border-line p-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_130px_auto]">
                  <Field label="Zone name">
                    <input value={zone.label} onChange={(e) => setZone(index, { label: e.target.value })} className={inputClass} />
                  </Field>
                  <Field label="Fee (৳)">
                    <input type="number" min={0} step={10} value={zone.fee} onChange={(e) => setZone(index, { fee: num(e.target.value) })} className={inputClass} />
                  </Field>
                  <div className="flex items-end justify-end">
                    <button
                      type="button"
                      disabled={cfg.zones.length === 1}
                      onClick={() => setCfg({ ...cfg, zones: cfg.zones.filter((_, i) => i !== index) })}
                      aria-label={`Remove ${zone.label}`}
                      className="rounded-md p-2.5 text-subtle hover:bg-blush hover:text-rose-ink disabled:opacity-30"
                    >
                      <TrashIcon size={18} />
                    </button>
                  </div>
                </div>
                <Field label="Areas" className="mt-3">
                  <textarea
                    key={zone.areas.join("|")}
                    rows={2}
                    defaultValue={zone.areas.join(", ")}
                    onBlur={(e) => setZone(index, { areas: [...new Set(e.target.value.split(",").map((a) => a.trim()).filter(Boolean))] })}
                    className={`${inputClass} resize-y`}
                  />
                </Field>
                <div className="mt-3 flex flex-wrap gap-6 text-sm text-ink">
                  <label className="flex items-center gap-2">
                    <Switch checked={zone.cod} onChange={(on) => setZone(index, { cod: on })} label={`Cash on delivery in ${zone.label}`} /> Cash on delivery
                  </label>
                  <label className="flex items-center gap-2">
                    <Switch checked={zone.freeOver} onChange={(on) => setZone(index, { freeOver: on })} label={`Free delivery over the threshold in ${zone.label}`} /> Free over {cfg.freeThreshold ? `৳${cfg.freeThreshold.toLocaleString("en-IN")}` : "threshold"}
                  </label>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Time slots" text="Customers choose one of the slots that are on. The extra charge is added at checkout.">
          <ul className="divide-y divide-line">
            {cfg.slots.map((slot) => (
              <li key={slot.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                <label className="flex items-center gap-3 text-sm font-semibold text-ink">
                  <Switch checked={slot.enabled} onChange={(on) => setCfg({ ...cfg, slots: cfg.slots.map((s) => (s.id === slot.id ? { ...s, enabled: on } : s)) })} label={`${slot.label} slot`} />
                  {slot.label}
                </label>
                <label className="flex items-center gap-2 text-xs text-muted">
                  Extra charge ৳
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={slot.surcharge}
                    onChange={(e) => setCfg({ ...cfg, slots: cfg.slots.map((s) => (s.id === slot.id ? { ...s, surcharge: num(e.target.value) } : s)) })}
                    className={`${inputClass} w-24`}
                    aria-label={`Extra charge for ${slot.label}`}
                  />
                </label>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Add-ons" text="Extras shown on product pages. Gift extras also switch off with the Cakes & gifts section.">
          <ul className="divide-y divide-line">
            {addons.map((addon) => (
              <li key={addon.id} className="grid items-center gap-3 py-3 sm:grid-cols-[auto_1fr_1fr_110px]">
                <span className="flex items-center gap-3">
                  <Switch checked={addon.enabled} onChange={(on) => setAddon(addon.id, { enabled: on })} label={`${addon.name} add-on`} />
                  <span className="text-2xl" aria-hidden="true">
                    {addon.icon}
                  </span>
                </span>
                <input value={addon.name} onChange={(e) => setAddon(addon.id, { name: e.target.value })} className={inputClass} aria-label="Add-on name" />
                <span className="flex items-center gap-2">
                  <input value={addon.detail} onChange={(e) => setAddon(addon.id, { detail: e.target.value })} className={inputClass} aria-label={`${addon.name} detail`} />
                  {addon.section && <span className="shrink-0 rounded bg-cream px-1.5 py-0.5 text-[10px] font-bold text-subtle">{sectionInfo[addon.section].label}</span>}
                </span>
                <input type="number" min={1} step={50} value={addon.price} onChange={(e) => setAddon(addon.id, { price: num(e.target.value) })} className={inputClass} aria-label={`${addon.name} price`} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
