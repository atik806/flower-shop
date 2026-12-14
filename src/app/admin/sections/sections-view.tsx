"use client";

import { useState } from "react";
import { occasions } from "@/lib/catalog";
import { normalizeBdPhone } from "@/lib/delivery";
import { saveShopData, sectionInfo, useShopData, type PaymentMethod, type SectionKey } from "@/lib/shop-data";
import { walletAction, walletKindLabel, walletLabel, walletMethods, type ShopData, type WalletKind } from "@/lib/shop-model";
import { toast } from "@/lib/shop-state";
import { Button, Card, Field, inputClass, PageHeader, Switch } from "../ui";

const paymentInfo: { id: PaymentMethod; label: string; note: string }[] = [
  { id: "bkash", label: "bKash", note: "Mobile wallet" },
  { id: "nagad", label: "Nagad", note: "Mobile wallet" },
  { id: "card", label: "Visa / Mastercard / Amex", note: "Bangladeshi and international cards" },
  { id: "cod", label: "Cash on delivery", note: "Only offered in zones that allow it (see Delivery)" },
];

/** The shop's bKash / Nagad numbers that customers send money to at checkout. */
function WalletNumbers({ data }: { data: ShopData }) {
  const saved = data.paymentAccounts;
  const [draft, setDraft] = useState(saved);
  const [error, setError] = useState<Partial<Record<keyof ShopData["paymentAccounts"], string>>>({});
  const changed = JSON.stringify(draft) !== JSON.stringify(saved);

  const save = () => {
    const problems = Object.fromEntries(
      walletMethods.filter((m) => draft[m].number.trim() && !normalizeBdPhone(draft[m].number)).map((m) => [m, "Enter an 11-digit mobile number, e.g. 01886500542."]),
    );
    setError(problems);
    if (Object.keys(problems).length) return;
    const clean = Object.fromEntries(walletMethods.map((m) => [m, { ...draft[m], number: normalizeBdPhone(draft[m].number) ?? "" }])) as ShopData["paymentAccounts"];
    setDraft(clean);
    saveShopData({ paymentAccounts: clean });
    toast("Payment numbers saved", "Checkout shows the new numbers straight away.");
  };

  return (
    <Card
      title="bKash & Nagad numbers"
      text="Customers send the order total to these numbers and type the transaction ID at checkout. Leave a number empty to hide that wallet. Check each payment in your app, then mark the order as paid."
      className="lg:col-span-2"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {walletMethods.map((method) => {
          const account = draft[method];
          const on = data.payments[method];
          return (
            <div key={method} className="rounded-md border border-line p-4">
              <p className="text-sm font-bold text-ink">
                {walletLabel[method]}{" "}
                <span className={`ml-1 text-[11px] font-semibold ${on && normalizeBdPhone(saved[method].number) ? "text-sage-ink" : "text-subtle"}`}>
                  {!on ? "· switched off below" : normalizeBdPhone(saved[method].number) ? "· showing at checkout" : "· hidden (no number)"}
                </span>
              </p>
              <div className="mt-3 grid grid-cols-[1fr_auto] gap-3">
                <Field label="Number" error={error[method]}>
                  <input
                    value={account.number}
                    onChange={(e) => setDraft({ ...draft, [method]: { ...account, number: e.target.value } })}
                    inputMode="tel"
                    placeholder="01XXXXXXXXX"
                    maxLength={20}
                    aria-label={`${walletLabel[method]} number`}
                    className={`${inputClass} font-mono`}
                  />
                </Field>
                <Field label="Account type">
                  <select
                    value={account.kind}
                    onChange={(e) => setDraft({ ...draft, [method]: { ...account, kind: e.target.value as WalletKind } })}
                    aria-label={`${walletLabel[method]} account type`}
                    className={inputClass}
                  >
                    {(Object.keys(walletKindLabel) as WalletKind[]).map((kind) => (
                      <option key={kind} value={kind}>{walletKindLabel[kind]}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <p className="mt-2 text-[11px] text-subtle">Customers are told to use “{walletAction[account.kind]}”.</p>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        {changed && <Button variant="ghost" onClick={() => { setDraft(saved); setError({}); }}>Discard</Button>}
        <Button onClick={save} disabled={!changed}>Save numbers</Button>
      </div>
    </Card>
  );
}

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

      <section className="mt-5 rounded-lg border border-line bg-surface p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className={`text-[11px] font-bold uppercase tracking-[0.14em] ${data.sizeChoice ? "text-sage-ink" : "text-subtle"}`}>{data.sizeChoice ? "On · customers pick a size" : "Off · one price per product"}</p>
            <h2 className="display-font mt-2 text-2xl font-bold text-ink">Size choices</h2>
          </div>
          <Switch
            size="lg"
            checked={data.sizeChoice}
            onChange={(on) => {
              saveShopData({ sizeChoice: on });
              toast(on ? "Size choices on" : "Size choices off", on ? "Customers pick Classic, Deluxe or Grand again." : "Every product sells at its first price. The other sizes are kept for later.");
            }}
            label="Size choices"
          />
        </div>
        <p className="mt-3 text-sm leading-6 text-muted">
          {data.sizeChoice
            ? "Each product shows its sizes (e.g. Classic, Deluxe, Grand) with their own prices, and the customer picks one."
            : "Each product has one price and no size picker. Set the price when you edit a product. Turning this on brings back the sizes and prices you saved before."}
        </p>
      </section>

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

        <WalletNumbers key={JSON.stringify(data.paymentAccounts)} data={data} />

        <Card title="Payment methods" text="At least one method must stay on. Card payments need the online payment gateway; bKash and Nagad also work by hand with the numbers above.">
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
