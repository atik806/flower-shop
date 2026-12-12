"use client";

import { occasions } from "@/lib/catalog";
import { saveShopData, sectionInfo, useShopData, type PaymentMethod, type SectionKey } from "@/lib/shop-data";
import { toast } from "@/lib/shop-state";
import { Card, PageHeader, Switch } from "../ui";

const paymentInfo: { id: PaymentMethod; label: string; note: string }[] = [
  { id: "bkash", label: "bKash", note: "Mobile wallet" },
  { id: "nagad", label: "Nagad", note: "Mobile wallet" },
  { id: "card", label: "Visa / Mastercard / Amex", note: "Bangladeshi and international cards" },
  { id: "cod", label: "Cash on delivery", note: "Only offered in zones that allow it (see Delivery)" },
];

export default function SectionsView() {
  const data = useShopData();

  const toggleSection = (key: SectionKey, on: boolean) => {
    saveShopData({ sections: { ...data.sections, [key]: on } });
    toast(`${sectionInfo[key].label} ${on ? "turned on" : "turned off"}`, on ? "Back in the shop: menu, products and extras." : "Hidden from the menu, shop, search and extras.");
  };

  const enabledPayments = paymentInfo.filter((p) => data.payments[p.id]).length;

  return (
    <>
      <PageHeader title="Sections & payments" text="Switch whole parts of the shop on or off. Changes show on the shop straight away." />

      <div className="grid gap-5 lg:grid-cols-2">
        {(Object.keys(sectionInfo) as SectionKey[]).map((key) => {
          const info = sectionInfo[key];
          const on = data.sections[key];
          const productCount = data.products.filter((p) => info.types.includes(p.type)).length;
          const addonCount = data.addons.filter((a) => a.section === key).length;
          return (
            <section key={key} className={`rounded-lg border p-6 transition-colors ${on ? "border-line bg-surface" : "border-rose-ink/30 bg-blush-soft"}`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className={`text-[11px] font-bold uppercase tracking-[0.14em] ${on ? "text-sage-ink" : "text-rose-ink"}`}>{on ? "On · showing in the shop" : "Off · hidden from the shop"}</p>
                  <h2 className="display-font mt-2 text-2xl font-bold text-ink">{info.label}</h2>
                </div>
                <Switch size="lg" checked={on} onChange={(next) => toggleSection(key, next)} label={`${info.label} section`} />
              </div>
              <p className="mt-3 text-sm leading-6 text-muted">{info.description}</p>
              <p className="mt-4 text-xs text-subtle">
                {productCount} product{productCount === 1 ? "" : "s"}
                {addonCount > 0 && ` · ${addonCount} extras`}
                {" · "}customers with these in their basket are asked to remove them at checkout.
              </p>
            </section>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Occasions" text="Turned-off occasions disappear from the menus, filters and home page. Their page shows a friendly 'taking a break' message.">
          <ul className="divide-y divide-line">
            {occasions.map((occasion) => (
              <li key={occasion.slug} className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-sm text-ink">{occasion.label}</span>
                <Switch
                  checked={data.occasions[occasion.slug]}
                  onChange={(on) => {
                    saveShopData({ occasions: { ...data.occasions, [occasion.slug]: on } });
                    toast(`${occasion.label} ${on ? "shown" : "hidden"}`);
                  }}
                  label={`${occasion.label} occasion`}
                />
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Payment methods" text="At least one method must stay on.">
          <ul className="divide-y divide-line">
            {paymentInfo.map((method) => {
              const on = data.payments[method.id];
              return (
                <li key={method.id} className="flex items-center justify-between gap-4 py-3">
                  <span>
                    <span className="block text-sm font-semibold text-ink">{method.label}</span>
                    <span className="block text-[11px] text-subtle">{method.note}</span>
                  </span>
                  <Switch
                    checked={on}
                    disabled={on && enabledPayments === 1}
                    onChange={(next) => {
                      saveShopData({ payments: { ...data.payments, [method.id]: next } });
                      toast(`${method.label} ${next ? "turned on" : "turned off"}`, "Checkout, footer and basket updated.");
                    }}
                    label={method.label}
                  />
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </>
  );
}
