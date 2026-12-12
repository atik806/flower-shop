"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { normalizeBdPhone } from "@/lib/delivery";
import { saveShopData, useShopData, type ShopContent } from "@/lib/shop-data";
import { toast } from "@/lib/shop-state";
import { resizeImage } from "../products/image-tools";
import { Button, Card, Field, inputClass, PageHeader } from "../ui";

const heroChoices = ["/images/hero-bouquet.jpg", "/products/garden-party.jpg", "/products/crimson-promise.jpg", "/products/sunshine-bouquet.jpg", "/products/tulip-medley.jpg", "/products/pink-lemonade.jpg"];

export default function ContentView() {
  const data = useShopData();
  const [draft, setDraft] = useState<ShopContent>(data.content);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(data.content);
  const setHero = (patch: Partial<ShopContent["hero"]>) => setDraft((d) => ({ ...d, hero: { ...d.hero, ...patch } }));
  const setContact = (patch: Partial<ShopContent["contact"]>) => setDraft((d) => ({ ...d, contact: { ...d.contact, ...patch } }));

  const save = () => {
    const e: Record<string, string> = {};
    if (draft.hero.title.trim().length < 3) e.title = "Add a headline.";
    if (draft.contact.phone && !/^[\d\s+()-]{6,}$/.test(draft.contact.phone)) e.phone = "Use digits, spaces and dashes only.";
    if (draft.contact.whatsapp && !normalizeBdPhone(draft.contact.whatsapp) && !/^\+\d[\d\s-]{7,}$/.test(draft.contact.whatsapp)) e.whatsapp = "Enter a BD mobile (01XXX XXXXXX) or an international number with +.";
    if (draft.contact.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(draft.contact.email)) e.email = "Enter a valid email address.";
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!saveShopData({ content: draft })) {
      toast("Couldn't save", "Browser storage is full. Try a smaller hero photo.");
      return;
    }
    toast("Store content saved", "The home page, header and contact details are updated.");
  };

  return (
    <>
      <PageHeader
        title="Store content"
        text="The words and photo customers see first, and how they can reach you."
        actions={
          <>
            {dirty && (
              <Button variant="ghost" onClick={() => setDraft(data.content)}>
                Discard
              </Button>
            )}
            <Button onClick={save} disabled={!dirty}>
              Save changes
            </Button>
          </>
        }
      />

      <div className="space-y-6">
        <Card title="Announcement bar" text="Shown at the top of every page, next to the same-day countdown. Leave empty to hide it.">
          <input value={draft.announcement} onChange={(e) => setDraft({ ...draft, announcement: e.target.value })} maxLength={90} className={inputClass} aria-label="Announcement" />
        </Card>

        <Card title="Home page hero">
          <div className="relative mb-6 overflow-hidden rounded-md bg-[#2a1f1c]" aria-hidden="true">
            <Image src={draft.hero.image} alt="" fill sizes="900px" className="object-cover object-[70%_center]" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#21140f]/85 via-[#21140f]/55 to-transparent" />
            <div className="relative max-w-[380px] p-6 text-white sm:p-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#f3c9cf]">{draft.hero.eyebrow}</p>
              <p className="display-font mt-2 text-3xl font-bold leading-tight">{draft.hero.title || "Headline"}</p>
              <p className="mt-2 text-sm text-white/85">{draft.hero.text}</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Small label">
              <input value={draft.hero.eyebrow} onChange={(e) => setHero({ eyebrow: e.target.value })} maxLength={40} className={inputClass} />
            </Field>
            <Field label="Headline" error={errors.title}>
              <input value={draft.hero.title} onChange={(e) => setHero({ title: e.target.value })} maxLength={60} className={inputClass} />
            </Field>
            <Field label="Short intro" className="sm:col-span-2">
              <input value={draft.hero.text} onChange={(e) => setHero({ text: e.target.value })} maxLength={120} className={inputClass} />
            </Field>
          </div>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Photo</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[...new Set([...heroChoices, ...(draft.hero.image.startsWith("data:") ? [draft.hero.image] : [])])].map((src) => (
              <button
                key={src.slice(0, 60)}
                type="button"
                onClick={() => setHero({ image: src })}
                aria-pressed={draft.hero.image === src}
                className={`relative h-16 w-24 overflow-hidden rounded ${draft.hero.image === src ? "ring-2 ring-rose ring-offset-2 ring-offset-surface" : "opacity-80 hover:opacity-100"}`}
              >
                <Image src={src} alt="" fill sizes="96px" className="object-cover" />
              </button>
            ))}
            <button type="button" onClick={() => fileRef.current?.click()} className="h-16 w-24 rounded border border-dashed border-line-strong text-[11px] font-bold text-muted hover:border-rose-ink hover:text-rose-ink">
              Upload…
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  setHero({ image: await resizeImage(file, 1600, 0.78) });
                } catch (error) {
                  toast("Photo not added", (error as Error).message);
                }
                e.target.value = "";
              }}
            />
          </div>
        </Card>

        <Card title="Contact details" text="Used in the footer, contact page and order tracking.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone" error={errors.phone}>
              <input value={draft.contact.phone} onChange={(e) => setContact({ phone: e.target.value })} className={inputClass} />
            </Field>
            <Field label="WhatsApp" error={errors.whatsapp}>
              <input value={draft.contact.whatsapp} onChange={(e) => setContact({ whatsapp: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Email" error={errors.email}>
              <input type="email" value={draft.contact.email} onChange={(e) => setContact({ email: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Opening hours">
              <input value={draft.contact.hours} onChange={(e) => setContact({ hours: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Studio address" className="sm:col-span-2">
              <input value={draft.contact.address} onChange={(e) => setContact({ address: e.target.value })} className={inputClass} />
            </Field>
          </div>
        </Card>
      </div>
    </>
  );
}
