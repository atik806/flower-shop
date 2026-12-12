"use client";

import Link from "next/link";
import type { TextItem } from "@/lib/site-content";
import { EditorHeader, HeadingFields, ImagePicker, ListEditor, NumberInput, Section, TextArea, TextInput, useSiteDraft } from "../editor-kit";

const textItem = (): TextItem => ({ title: "", text: "" });

export default function HomeEditor() {
  const { draft, setDraft, dirty, save, discard } = useSiteDraft("home", "The home page is updated.");
  const set = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) => setDraft({ ...draft, [key]: value });
  return (
    <>
      <EditorHeader title="Home page" text="Every heading and block of text on the home page, in page order." dirty={dirty} onSave={save} onDiscard={discard} />
      <div className="space-y-4">
        <p className="rounded-md bg-blush-soft p-4 text-xs leading-5 text-muted">
          The top hero (headline, photo, buttons) and the announcement bar are in <Link href="/admin/content" className="font-bold text-rose-ink">Store content</Link>. Which products appear comes from <Link href="/admin/products" className="font-bold text-rose-ink">Products</Link> (best-seller rank, same-day, visibility).
        </p>

        <Section title="Promise strip" text="The 4 short promises under the hero. {cutoff} shows the same-day cut-off time, {payments} lists the payment methods that are on." defaultOpen>
          <ListEditor
            items={draft.promises}
            onChange={(promises) => set("promises", promises)}
            create={textItem}
            addLabel="Add promise"
            itemLabel={(item) => item.title}
            max={4}
            render={(item, update) => (
              <div className="grid gap-3 sm:grid-cols-2">
                <TextInput label="Title" value={item.title} max={40} onChange={(title) => update({ ...item, title })} />
                <TextInput label="Text" value={item.text} max={80} onChange={(text) => update({ ...item, text })} />
              </div>
            )}
          />
        </Section>

        <Section title="Shop by occasion" text="Heading above the occasion tiles. Tile names and photos are in Store content → Occasions.">
          <HeadingFields value={draft.occasions} onChange={(value) => set("occasions", value)} />
        </Section>

        <Section title="Best sellers" text="The 4 products with the best best-seller rank are shown.">
          <HeadingFields value={draft.bestSellers} onChange={(value) => set("bestSellers", value)} />
        </Section>

        <Section title="Celebration flowers panel" text="The green panel. Lists the 3 most popular birthday, anniversary and congratulations bouquets that aren't already best sellers.">
          <HeadingFields value={draft.celebration} onChange={(value) => set("celebration", { ...draft.celebration, ...value })} titleLabel="Heading (first part)" />
          <TextInput label="Heading (pink italic part)" value={draft.celebration.highlight} max={40} onChange={(highlight) => set("celebration", { ...draft.celebration, highlight })} />
          <TextArea label="Text" value={draft.celebration.text} max={300} onChange={(text) => set("celebration", { ...draft.celebration, text })} />
          <ImagePicker label="Photo" value={draft.celebration.image} onChange={(image) => set("celebration", { ...draft.celebration, image })} />
        </Section>

        <Section title="Same-day picks">
          <HeadingFields value={draft.sameDay} onChange={(value) => set("sameDay", value)} />
        </Section>

        <Section title="Plants" text="Shown while the Plants section is on.">
          <HeadingFields value={draft.plants} onChange={(value) => set("plants", value)} />
        </Section>

        <Section title="How it works">
          <HeadingFields value={draft.how} onChange={(value) => set("how", { ...draft.how, ...value })} titleLabel="Heading (first line)" />
          <TextInput label="Heading (pink italic line)" value={draft.how.highlight} max={40} onChange={(highlight) => set("how", { ...draft.how, highlight })} />
          <TextArea label="Text" value={draft.how.text} max={300} onChange={(text) => set("how", { ...draft.how, text })} />
          <ListEditor
            items={draft.how.steps}
            onChange={(steps) => set("how", { ...draft.how, steps })}
            create={textItem}
            addLabel="Add step"
            itemLabel={(item) => item.title}
            max={6}
            render={(item, update) => (
              <div className="grid gap-3">
                <TextInput label="Step title" value={item.title} max={50} onChange={(title) => update({ ...item, title })} />
                <TextArea label="Step text" value={item.text} rows={2} max={240} onChange={(text) => update({ ...item, text })} />
              </div>
            )}
          />
        </Section>

        <Section title="Reviews strip" text="The moving row of reviews. The reviews themselves are in Reviews.">
          <HeadingFields value={draft.reviews} onChange={(value) => set("reviews", { ...draft.reviews, ...value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberInput label="Average rating shown" value={draft.reviews.rating} min={0} max={5} step={0.1} onChange={(rating) => set("reviews", { ...draft.reviews, rating: Math.min(5, Math.max(0, rating)) })} />
            <NumberInput label="Number of ratings shown" value={draft.reviews.count} min={0} onChange={(count) => set("reviews", { ...draft.reviews, count: Math.max(0, Math.round(count)) })} />
          </div>
        </Section>

        <Section title="Where we deliver" text="Zones and fees come from Delivery & add-ons. {slots} shows how many delivery slots are on.">
          <HeadingFields value={draft.areas} onChange={(value) => set("areas", { ...draft.areas, ...value })} />
          <TextArea label="Text" value={draft.areas.text} max={300} onChange={(text) => set("areas", { ...draft.areas, text })} />
        </Section>

        <Section title="Reminder banner" text="The green banner at the bottom of the home page.">
          <TextInput label="Heading" value={draft.reminder.title} max={60} onChange={(title) => set("reminder", { ...draft.reminder, title })} />
          <TextInput label="Text" value={draft.reminder.text} max={140} onChange={(text) => set("reminder", { ...draft.reminder, text })} />
          <TextInput label="Button" value={draft.reminder.button} max={30} onChange={(button) => set("reminder", { ...draft.reminder, button })} />
        </Section>
      </div>
    </>
  );
}
