"use client";

import { useState, type ReactNode } from "react";
import type { FaqGroup } from "@/lib/site-content";
import { EditorHeader, HeadingFields, ImagePicker, ListEditor, Section, TextArea, TextInput, useSiteDraft } from "../editor-kit";

function AboutEditor({ tabs }: { tabs: ReactNode }) {
  const { draft, setDraft, dirty, save, discard } = useSiteDraft("about", "The Our story page is updated.");
  return (
    <>
      <EditorHeader title="Our story page" text="/about" dirty={dirty} onSave={save} onDiscard={discard} above={tabs} />
      <div className="space-y-4">
        <Section title="Top of the page" defaultOpen>
          <HeadingFields value={draft} onChange={(value) => setDraft({ ...draft, ...value })} />
          <TextArea label="Intro" value={draft.intro} max={300} onChange={(intro) => setDraft({ ...draft, intro })} />
        </Section>
        <Section title="Story" defaultOpen>
          <TextInput label="Heading" value={draft.heading} max={60} onChange={(heading) => setDraft({ ...draft, heading })} />
          <TextArea label="Text" hint="Leave an empty line between paragraphs." rows={7} max={2000} value={draft.body} onChange={(body) => setDraft({ ...draft, body })} />
          <ImagePicker label="Photo" value={draft.image} onChange={(image) => setDraft({ ...draft, image })} />
        </Section>
        <Section title="Numbers" text="The row of figures under the story. Remove all to hide the row.">
          <ListEditor
            items={draft.stats}
            onChange={(stats) => setDraft({ ...draft, stats })}
            create={() => ({ value: "", label: "" })}
            addLabel="Add number"
            itemLabel={(item) => `${item.value} ${item.label}`}
            max={4}
            render={(item, update) => (
              <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
                <TextInput label="Number" value={item.value} max={12} onChange={(value) => update({ ...item, value })} />
                <TextInput label="Label" value={item.label} max={40} onChange={(label) => update({ ...item, label })} />
              </div>
            )}
          />
        </Section>
        <Section title="Small print">
          <TextInput label="Note at the bottom" hint="Leave empty to hide it." value={draft.note} max={200} onChange={(note) => setDraft({ ...draft, note })} />
        </Section>
      </div>
    </>
  );
}

function FaqEditor({ tabs }: { tabs: ReactNode }) {
  const { draft, setDraft, dirty, save, discard } = useSiteDraft("faq", "The FAQ page is updated.");
  const newGroup = (): FaqGroup => ({ title: "", items: [{ q: "", a: "" }] });
  return (
    <>
      <EditorHeader title="Help & FAQ page" text="/faq" dirty={dirty} onSave={save} onDiscard={discard} above={tabs} />
      <div className="space-y-4">
        <Section title="Top of the page" defaultOpen>
          <HeadingFields value={draft} onChange={(value) => setDraft({ ...draft, ...value })} />
          <TextInput label="Intro" hint="A Contact us link is added after it." value={draft.intro} max={200} onChange={(intro) => setDraft({ ...draft, intro })} />
        </Section>
        <Section title="Questions" text="Groups of questions and answers, in page order." defaultOpen>
          <ListEditor
            items={draft.groups}
            onChange={(groups) => setDraft({ ...draft, groups })}
            create={newGroup}
            addLabel="Add group"
            itemLabel={(group) => `${group.title} (${group.items.length})`}
            max={10}
            render={(group, update) => (
              <div className="space-y-3">
                <TextInput label="Group title" value={group.title} max={50} onChange={(title) => update({ ...group, title })} />
                <ListEditor
                  items={group.items}
                  onChange={(items) => update({ ...group, items })}
                  create={() => ({ q: "", a: "" })}
                  addLabel="Add question"
                  itemLabel={(item) => item.q}
                  max={20}
                  render={(item, updateItem) => (
                    <div className="space-y-3">
                      <TextInput label="Question" value={item.q} max={140} onChange={(q) => updateItem({ ...item, q })} />
                      <TextArea label="Answer" value={item.a} rows={3} max={800} onChange={(a) => updateItem({ ...item, a })} />
                    </div>
                  )}
                />
              </div>
            )}
          />
        </Section>
      </div>
    </>
  );
}

function CareEditor({ tabs }: { tabs: ReactNode }) {
  const { draft, setDraft, dirty, save, discard } = useSiteDraft("care", "The care guide is updated.");
  return (
    <>
      <EditorHeader title="Care guide page" text="/care" dirty={dirty} onSave={save} onDiscard={discard} above={tabs} />
      <div className="space-y-4">
        <Section title="Top of the page" defaultOpen>
          <HeadingFields value={draft} onChange={(value) => setDraft({ ...draft, ...value })} />
          <TextArea label="Intro" value={draft.intro} max={300} onChange={(intro) => setDraft({ ...draft, intro })} />
        </Section>
        <Section title="Cut flower tips" text="Numbered cards. Remove all to hide the section.">
          <TextInput label="Section heading" value={draft.flowersTitle} max={50} onChange={(flowersTitle) => setDraft({ ...draft, flowersTitle })} />
          <ListEditor
            items={draft.tips}
            onChange={(tips) => setDraft({ ...draft, tips })}
            create={() => ({ title: "", text: "" })}
            addLabel="Add tip"
            itemLabel={(item) => item.title}
            max={12}
            render={(item, update) => (
              <div className="space-y-3">
                <TextInput label="Title" value={item.title} max={50} onChange={(title) => update({ ...item, title })} />
                <TextArea label="Text" value={item.text} rows={2} max={300} onChange={(text) => update({ ...item, text })} />
              </div>
            )}
          />
        </Section>
        <Section title="Plant guides" text="Cards with a photo. Remove all to hide the section.">
          <TextInput label="Section heading" value={draft.plantsTitle} max={50} onChange={(plantsTitle) => setDraft({ ...draft, plantsTitle })} />
          <ListEditor
            items={draft.plants}
            onChange={(plants) => setDraft({ ...draft, plants })}
            create={() => ({ name: "", image: "/products/peace-lily.jpg", text: "" })}
            addLabel="Add plant"
            itemLabel={(item) => item.name}
            max={9}
            render={(item, update) => (
              <div className="space-y-3">
                <TextInput label="Plant" value={item.name} max={40} onChange={(name) => update({ ...item, name })} />
                <TextArea label="Care text" value={item.text} rows={2} max={300} onChange={(text) => update({ ...item, text })} />
                <ImagePicker label="Photo" value={item.image} maxSize={900} onChange={(image) => update({ ...item, image })} />
              </div>
            )}
          />
        </Section>
      </div>
    </>
  );
}

const tabs = [
  { id: "about", label: "Our story", Editor: AboutEditor },
  { id: "faq", label: "Help & FAQ", Editor: FaqEditor },
  { id: "care", label: "Care guide", Editor: CareEditor },
] as const;

export default function PagesEditor() {
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("about");
  const { Editor } = tabs.find((t) => t.id === tab)!;
  const tablist = (
      <div role="tablist" aria-label="Page" className="mb-3 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-xs font-bold ${tab === t.id ? "bg-rose text-white" : "border border-line bg-surface text-muted hover:text-rose-ink"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
  );
  return <Editor key={tab} tabs={tablist} />;
}
