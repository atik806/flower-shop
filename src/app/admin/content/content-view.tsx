"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { normalizeBdPhone } from "@/lib/delivery";
import { allOccasions, saveShopData, useShopData, type ShopContent } from "@/lib/shop-data";
import type { SiteContent } from "@/lib/site-content";
import BrandLogo from "@/components/brand-logo";
import { ImagePicker, TextArea, TextInput } from "../editor-kit";
import { toast } from "@/lib/shop-state";
import { resizeImage } from "../products/image-tools";
import { Button, Card, Field, inputClass, PageHeader } from "../ui";

const heroChoices = ["/images/hero-bouquet.jpg", "/products/garden-party.jpg", "/products/crimson-promise.jpg", "/products/sunshine-bouquet.jpg", "/products/tulip-medley.jpg", "/products/pink-lemonade.jpg"];

export default function ContentView() {
  const data = useShopData();
  const [draft, setDraft] = useState<ShopContent>(data.content);
  const [brand, setBrand] = useState<SiteContent["brand"]>(data.site.brand);
  const [occasionText, setOccasionText] = useState<SiteContent["occasions"]>(data.site.occasions);
  const logoRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty =
    JSON.stringify(draft) !== JSON.stringify(data.content) ||
    JSON.stringify(brand) !== JSON.stringify(data.site.brand) ||
    JSON.stringify(occasionText) !== JSON.stringify(data.site.occasions);
  const setOccasion = (slug: keyof SiteContent["occasions"], patch: Partial<SiteContent["occasions"][typeof slug]>) =>
    setOccasionText((current) => ({ ...current, [slug]: { ...current[slug], ...patch } }));
  const setHero = (patch: Partial<ShopContent["hero"]>) => setDraft((d) => ({ ...d, hero: { ...d.hero, ...patch } }));
  const setContact = (patch: Partial<ShopContent["contact"]>) => setDraft((d) => ({ ...d, contact: { ...d.contact, ...patch } }));

  const save = () => {
    const e: Record<string, string> = {};
    if (draft.hero.title.trim().length < 3) e.title = "Add a headline.";
    if (draft.contact.phone && !/^[\d\s+()-]{6,}$/.test(draft.contact.phone)) e.phone = "Use digits, spaces and dashes only.";
    if (draft.contact.whatsapp && !normalizeBdPhone(draft.contact.whatsapp) && !/^\+\d[\d\s-]{7,}$/.test(draft.contact.whatsapp)) e.whatsapp = "Enter a BD mobile (01XXX XXXXXX) or an international number with +.";
    if (draft.contact.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(draft.contact.email)) e.email = "Enter a valid email address.";
    if (Object.values(occasionText).some((o) => !o.label.trim())) e.occasions = "Every occasion needs a name.";
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!saveShopData({ content: draft, site: { ...data.site, brand, occasions: occasionText } })) {
      toast("Couldn't save", "Browser storage is full. Try a smaller hero photo.");
      return;
    }
    toast("Store content saved", "The logo, hero, footer, occasions and contact details are updated.");
  };

  return (
    <>
      <PageHeader
        title="Store content"
        text="Your logo, the home page hero, the footer, occasions and contact details."
        actions={
          <>
            {dirty && (
              <Button
                variant="ghost"
                onClick={() => {
                  setDraft(data.content);
                  setBrand(data.site.brand);
                  setOccasionText(data.site.occasions);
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

      <div className="space-y-6">
        <Card title="Logo" text="Shown in the header, menu, footer and admin. PNG with a transparent background works best.">
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex h-24 items-center rounded-md border border-line bg-paper px-5">
              {brand.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={brand.logo} alt="New logo" className="h-16 w-auto object-contain" />
              ) : (
                <BrandLogo className="h-16" />
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" onClick={() => logoRef.current?.click()}>
                Upload new logo
              </Button>
              {brand.logo && (
                <Button variant="danger" onClick={() => setBrand({ ...brand, logo: "" })}>
                  Use the Phool Ghor logo
                </Button>
              )}
            </div>
            <input
              ref={logoRef}
              type="file"
              accept="image/png,image/webp,image/svg+xml,image/jpeg"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (file.size > 600_000) {
                  toast("Logo too large", "Use an image under 600 KB.");
                  return;
                }
                // Keep PNG/SVG transparency: store the file as-is instead of converting to JPEG.
                const reader = new FileReader();
                reader.onload = () => setBrand((b) => ({ ...b, logo: String(reader.result) }));
                reader.readAsDataURL(file);
              }}
            />
          </div>
        </Card>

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
            <Field label="Main button">
              <input value={draft.hero.primaryButton} onChange={(e) => setHero({ primaryButton: e.target.value })} maxLength={24} className={inputClass} />
            </Field>
            <Field label="Second link">
              <input value={draft.hero.secondaryButton} onChange={(e) => setHero({ secondaryButton: e.target.value })} maxLength={24} className={inputClass} />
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

        <Card title="Occasions" text="Names, page intros and tile photos. Turn occasions on or off in Sections & payments.">
          {errors.occasions && <p className="mb-3 text-xs font-semibold text-rose-ink">{errors.occasions}</p>}
          <div className="space-y-4">
            {allOccasions(data).map(({ slug }) => (
              <details key={slug} className="rounded-md border border-line bg-paper p-4">
                <summary className="cursor-pointer text-sm font-semibold text-ink">
                  {occasionText[slug].label || "Unnamed"} <span className="font-normal text-subtle">/occasions/{slug}</span>
                </summary>
                <div className="mt-4 space-y-3">
                  <TextInput label="Name" value={occasionText[slug].label} max={30} onChange={(label) => setOccasion(slug, { label })} />
                  <TextArea label="Intro on the occasion page" rows={2} max={240} value={occasionText[slug].intro} onChange={(intro) => setOccasion(slug, { intro })} />
                  <ImagePicker label="Tile photo" value={occasionText[slug].image} maxSize={900} onChange={(image) => setOccasion(slug, { image })} />
                </div>
              </details>
            ))}
          </div>
        </Card>

        <Card title="Footer" text="The text in the green footer on every page.">
          <div className="space-y-4">
            <TextArea label="About text under the logo" rows={2} max={200} value={brand.footerText} onChange={(footerText) => setBrand({ ...brand, footerText })} />
            <TextInput label="Newsletter heading" max={60} value={brand.newsletterTitle} onChange={(newsletterTitle) => setBrand({ ...brand, newsletterTitle })} />
            <TextInput label="Newsletter text" max={160} value={brand.newsletterText} onChange={(newsletterText) => setBrand({ ...brand, newsletterText })} />
            <TextInput label="Copyright line" max={140} value={brand.copyright} onChange={(copyright) => setBrand({ ...brand, copyright })} />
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
