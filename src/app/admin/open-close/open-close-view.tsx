"use client";

import { useState } from "react";
import ClosedPage from "@/components/closed-page";
import { Dialog } from "@/components/dialog";
import { saveShopData, useShopData } from "@/lib/shop-data";
import type { ShopClosure } from "@/lib/shop-model";
import { toast } from "@/lib/shop-state";
import { Button, Card, Field, inputClass, PageHeader, Switch } from "../ui";

const tidy = (closure: ShopClosure): ShopClosure => ({ ...closure, title: closure.title.trim(), message: closure.message.trim(), reopens: closure.reopens.trim() });

export default function OpenCloseView() {
  const { closure: saved, theme } = useShopData();
  // Only the fields being edited, so a change saved elsewhere still shows in the others.
  const [edits, setEdits] = useState<Partial<Omit<ShopClosure, "on">>>({});
  const [confirming, setConfirming] = useState(false);
  const draft: ShopClosure = { ...saved, ...edits };
  const changed = JSON.stringify(tidy(draft)) !== JSON.stringify(saved);
  const titleError = draft.title.trim() ? undefined : "Write a heading for the closed page.";

  const save = (on: boolean) => {
    saveShopData({ closure: { ...tidy(draft), on } });
    setEdits({});
  };
  const close = () => {
    setConfirming(false);
    save(true);
    toast("Shop closed", "Customers now see the closed page.");
  };
  const open = () => {
    // Opening never waits for the words to be finished.
    saveShopData({ closure: { ...saved, on: false } });
    toast("Shop open", "Customers can browse and order again.");
  };

  return (
    <>
      <PageHeader title="Open / close shop" text="Close the whole website to customers, for example for a holiday. You can keep using this admin panel while it's closed." />

      <section className={`rounded-lg border p-6 transition-colors ${saved.on ? "border-rose-ink/30 bg-blush-soft" : "border-line bg-surface"}`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className={`text-[11px] font-bold uppercase tracking-[0.14em] ${saved.on ? "text-rose-ink" : "text-sage-ink"}`}>{saved.on ? "Closed · customers can't enter" : "Open · customers can order"}</p>
            <h2 className="display-font mt-2 text-2xl font-bold text-ink">{saved.on ? "The shop is closed" : "The shop is open"}</h2>
          </div>
          <Switch size="lg" checked={!saved.on} disabled={!saved.on && Boolean(titleError)} onChange={(next) => (next ? open() : setConfirming(true))} label="Shop open" />
        </div>
        <p className="mt-3 max-w-[640px] text-sm leading-6 text-muted">
          {saved.on
            ? "Every page of the website shows the closed page and no orders can be placed. You and your team can still look around the shop while signed in."
            : "Turn this off to show the closed page on every page of the website and stop new orders. Orders you already have stay in Orders."}
        </p>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="What customers read" text="Shown only while the shop is closed. Phone, WhatsApp and email come from Store content.">
          <div className="space-y-4">
            <Field label="Heading" error={titleError}>
              <input className={inputClass} value={draft.title} maxLength={80} onChange={(e) => setEdits({ ...edits, title: e.target.value })} />
            </Field>
            <Field label="Message">
              <textarea className={inputClass} rows={4} value={draft.message} maxLength={500} onChange={(e) => setEdits({ ...edits, message: e.target.value })} />
            </Field>
            <Field label="Opens again" hint="Optional, e.g. Saturday at 10 am. This is only text: the shop opens when you turn the switch on.">
              <input className={inputClass} value={draft.reopens} maxLength={80} onChange={(e) => setEdits({ ...edits, reopens: e.target.value })} />
            </Field>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            {changed && <Button variant="ghost" onClick={() => setEdits({})}>Discard</Button>}
            <Button
              disabled={!changed || Boolean(titleError)}
              onClick={() => {
                save(saved.on);
                toast("Closed page saved", saved.on ? "Customers see the new words straight away." : "Customers will see it when you close the shop.");
              }}
            >
              Save words
            </Button>
          </div>
        </Card>

        <Card title="Preview" text="How the closed page looks.">
          <div data-palette={theme.palette} data-season={theme.winter.on ? "winter" : undefined} className="overflow-hidden rounded-md border border-line bg-paper text-ink">
            <ClosedPage preview={draft} />
          </div>
        </Card>
      </div>

      <Dialog open={confirming} onClose={() => setConfirming(false)} label="Close the shop" variant="top" className="rounded-lg p-6">
        <h2 className="display-font text-2xl font-bold text-ink">Close the shop?</h2>
        <p className="mt-3 text-sm leading-6 text-muted">Customers won&apos;t be able to see products, place orders or track an order until you open it again.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirming(false)}>
            Cancel
          </Button>
          <Button onClick={close}>Close the shop</Button>
        </div>
      </Dialog>
    </>
  );
}
