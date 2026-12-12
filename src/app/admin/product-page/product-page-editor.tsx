"use client";

import Link from "next/link";
import { EditorHeader, ListEditor, Section, TextArea, TextInput, useSiteDraft } from "../editor-kit";

export default function ProductPageEditor() {
  const { draft, setDraft, dirty, save, discard } = useSiteDraft("product", "Every product page is updated.");
  const set = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) => setDraft({ ...draft, [key]: value });
  return (
    <>
      <EditorHeader title="Product page" text="Text that appears on every product page. Leave a field empty to hide it." dirty={dirty} onSave={save} onDiscard={discard} />
      <div className="space-y-4">
        <p className="rounded-md bg-blush-soft p-4 text-xs leading-5 text-muted">
          Each product&apos;s name, photos, sizes, prices, description, &quot;What&apos;s included&quot;, badge, rating and stock are in <Link href="/admin/products" className="font-bold text-rose-ink">Products</Link>. Delivery dates, time slots and fees are in <Link href="/admin/delivery" className="font-bold text-rose-ink">Delivery &amp; add-ons</Link>, and so are the &quot;Make it extra special&quot; add-ons.
        </p>

        <Section title="Size choice" defaultOpen>
          <TextInput label="Label on the middle size" hint="The small tag on the middle size, e.g. Popular. Leave empty to hide it." value={draft.popularLabel} max={20} onChange={(value) => set("popularLabel", value)} />
        </Section>

        <Section title="Message card" text="Step 3 on the product page." defaultOpen>
          <TextInput label="Placeholder in the message box" value={draft.messagePlaceholder} max={100} onChange={(value) => set("messagePlaceholder", value)} />
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Quick message ideas</p>
          <ListEditor
            items={draft.messageIdeas}
            onChange={(messageIdeas) => set("messageIdeas", messageIdeas)}
            create={() => ""}
            addLabel="Add message idea"
            itemLabel={(item) => item.split(/[.!?]/)[0]}
            max={8}
            render={(item, update) => <TextInput label="Message" hint="The button shows the first sentence; clicking it fills in the whole message." value={item} max={200} onChange={update} />}
          />
        </Section>

        <Section title="Trust badges" text="The 3 badges under the Add to basket button." defaultOpen>
          <ListEditor
            items={draft.trustBadges}
            onChange={(trustBadges) => set("trustBadges", trustBadges)}
            create={() => ""}
            addLabel="Add badge"
            itemLabel={(item) => item}
            max={3}
            render={(item, update) => <TextInput label="Badge text" value={item} max={40} onChange={update} />}
          />
        </Section>

        <Section title="Notes and care" text="The note under the photos and the care section." defaultOpen>
          <TextArea label="Seasonal note under the photos" value={draft.seasonalNote} max={300} onChange={(value) => set("seasonalNote", value)} />
          <TextArea label="Flower care (bouquets)" value={draft.flowerCare} max={600} onChange={(value) => set("flowerCare", value)} />
          <TextArea label="Plant care (plants)" value={draft.plantCare} max={600} onChange={(value) => set("plantCare", value)} />
        </Section>

        <Section title="Delivery & substitutions" text="The cut-off, fees and midnight charge are written automatically from your delivery settings, so they always match checkout. Add anything else here." defaultOpen>
          <TextArea label="Extra delivery text" value={draft.deliveryExtra} max={400} onChange={(value) => set("deliveryExtra", value)} />
        </Section>
      </div>
    </>
  );
}
