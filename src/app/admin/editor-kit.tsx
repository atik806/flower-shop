"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDownIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { products } from "@/lib/catalog";
import { saveShopData, useShopData } from "@/lib/shop-data";
import type { Heading, SiteContent } from "@/lib/site-content";
import { toast } from "@/lib/shop-state";
import { resizeImage } from "./products/image-tools";
import { Button, Field, inputClass } from "./ui";

/** Draft of one part of the site content, with save and discard. */
export function useSiteDraft<K extends keyof SiteContent>(key: K, savedMessage: string) {
  const data = useShopData();
  const saved = data.site[key];
  const [draft, setDraft] = useState<SiteContent[K]>(saved);
  const [base, setBase] = useState(saved);
  // Saved value changed elsewhere (another tab, reset): start from it again.
  if (base !== saved) {
    setBase(saved);
    setDraft(saved);
  }
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const save = () => {
    if (!saveShopData({ site: { ...data.site, [key]: draft } })) {
      toast("Couldn't save", "Please try again. Try smaller photos.");
      return false;
    }
    toast("Saved", savedMessage);
    return true;
  };
  return { draft, setDraft, dirty, save, discard: () => setDraft(saved) };
}

/**
 * Bar pinned to the bottom of the screen while there are unsaved changes, so Save is always one
 * tap away however far down the page you are. Also warns before leaving the page unsaved.
 */
export function UnsavedBar({ dirty, onSave, onDiscard }: { dirty: boolean; onSave: () => void; onDiscard: () => void }) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    // Room at the bottom so the bar never covers the last fields.
    document.body.style.paddingBottom = "88px";
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.body.style.paddingBottom = "";
    };
  }, [dirty]);
  if (!dirty) return null;
  return (
    <div role="region" aria-label="Unsaved changes" className="animate-rise fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-4 py-3 shadow-[0_-8px_30px_rgba(60,35,30,0.10)] backdrop-blur sm:px-6 lg:left-[250px]">
      <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink">
          <span className="h-2 w-2 shrink-0 rounded-full bg-rose" aria-hidden="true" />
          You have unsaved changes
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="ghost" onClick={onDiscard}>
            Discard
          </Button>
          <Button onClick={onSave}>Save changes</Button>
        </div>
      </div>
    </div>
  );
}

/** Page title with Discard and Save buttons; stays pinned under the admin header while scrolling. */
export function EditorHeader({ title, text, dirty, onSave, onDiscard, above }: { title: string; text?: string; dirty: boolean; onSave: () => void; onDiscard: () => void; above?: ReactNode }) {
  return (
    <>
    <UnsavedBar dirty={dirty} onSave={onSave} onDiscard={onDiscard} />
    <div className="sticky top-[60px] z-20 -mx-4 -mt-8 mb-6 border-b border-line bg-canvas/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 sm:py-4 lg:-mt-10">
      {above}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="display-font truncate text-2xl font-bold tracking-[-0.02em] text-ink sm:text-3xl">{title}</h1>
          {text && <p className="mt-1 hidden text-sm text-muted sm:block">{text}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {dirty && (
            <Button variant="ghost" onClick={onDiscard}>
              Discard
            </Button>
          )}
          <Button onClick={onSave} disabled={!dirty}>
            {dirty ? "Save" : "Saved"}
          </Button>
        </div>
      </div>
    </div>
    </>
  );
}

export function TextInput({ label, value, onChange, hint, max = 160, className }: { label: string; value: string; onChange: (value: string) => void; hint?: string; max?: number; className?: string }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <input value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    </Field>
  );
}

export function TextArea({ label, value, onChange, hint, rows = 3, max = 1200, className }: { label: string; value: string; onChange: (value: string) => void; hint?: string; rows?: number; max?: number; className?: string }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <textarea value={value} rows={rows} maxLength={max} onChange={(e) => onChange(e.target.value)} className={`${inputClass} resize-y leading-6`} />
    </Field>
  );
}

export function NumberInput({ label, value, onChange, hint, min = 0, max, step = 1 }: { label: string; value: number; onChange: (value: number) => void; hint?: string; min?: number; max?: number; step?: number }) {
  return (
    <Field label={label} hint={hint}>
      <input type="number" inputMode="decimal" value={Number.isFinite(value) ? value : ""} min={min} max={max} step={step} onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))} className={inputClass} />
    </Field>
  );
}

/** Small label + heading pair used by most page sections. */
export function HeadingFields({ value, onChange, eyebrowLabel = "Small label", titleLabel = "Heading" }: { value: Heading; onChange: (value: Heading) => void; eyebrowLabel?: string; titleLabel?: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextInput label={eyebrowLabel} value={value.eyebrow} max={40} onChange={(eyebrow) => onChange({ ...value, eyebrow })} />
      <TextInput label={titleLabel} value={value.title} max={80} onChange={(title) => onChange({ ...value, title })} />
    </div>
  );
}

/** Collapsible group so long editor pages stay easy to scan. */
export function Section({ title, text, children, defaultOpen = false }: { title: string; text?: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-lg border border-line bg-surface">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-start justify-between gap-4 p-5 text-left sm:p-6">
        <span>
          <span className="block text-base font-bold text-ink">{title}</span>
          {text && <span className="mt-1 block text-xs leading-5 text-subtle">{text}</span>}
        </span>
        <ChevronDownIcon size={18} className={`mt-1 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="space-y-4 border-t border-line p-5 sm:p-6">{children}</div>}
    </section>
  );
}

/** Edit a list: add, remove and reorder items. */
export function ListEditor<T>({
  items,
  onChange,
  render,
  create,
  addLabel,
  itemLabel,
  min = 0,
  max = 30,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  render: (item: T, update: (item: T) => void, index: number) => ReactNode;
  create: () => T;
  addLabel: string;
  itemLabel: (item: T, index: number) => string;
  min?: number;
  max?: number;
}) {
  const move = (from: number, to: number) => {
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className="rounded-md border border-line bg-paper p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="truncate text-xs font-bold text-muted">
              {index + 1}. {itemLabel(item, index) || "New item"}
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <button type="button" disabled={index === 0} onClick={() => move(index, index - 1)} aria-label="Move up" className="rounded px-2 py-1 text-xs text-muted hover:bg-blush disabled:opacity-30">
                ↑
              </button>
              <button type="button" disabled={index === items.length - 1} onClick={() => move(index, index + 1)} aria-label="Move down" className="rounded px-2 py-1 text-xs text-muted hover:bg-blush disabled:opacity-30">
                ↓
              </button>
              <button type="button" disabled={items.length <= min} onClick={() => onChange(items.filter((_, i) => i !== index))} aria-label="Remove" className="rounded p-1.5 text-rose-ink hover:bg-blush disabled:opacity-30">
                <TrashIcon size={15} />
              </button>
            </span>
          </div>
          {render(item, (next) => onChange(items.map((current, i) => (i === index ? next : current))), index)}
        </div>
      ))}
      {items.length < max && (
        <button type="button" onClick={() => onChange([...items, create()])} className="flex items-center gap-2 rounded-md border border-dashed border-line-strong px-4 py-2.5 text-xs font-bold text-muted hover:border-rose-ink hover:text-rose-ink">
          <PlusIcon size={14} /> {addLabel}
        </button>
      )}
    </div>
  );
}

const stockPhotos = [...new Set(["/images/hero-bouquet.jpg", ...products.flatMap((product) => product.images)])];

/** Pick one of the shop's photos or upload a new one. */
export function ImagePicker({ label, value, onChange, maxSize = 1400, choices = stockPhotos }: { label: string; value: string; onChange: (src: string) => void; maxSize?: number; choices?: string[] }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [showAll, setShowAll] = useState(false);
  const list = [...new Set([value, ...choices])].filter(Boolean);
  const visible = showAll ? list : list.slice(0, 7);
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {visible.map((src) => (
          <button
            key={src.slice(0, 80)}
            type="button"
            onClick={() => onChange(src)}
            aria-pressed={value === src}
            aria-label={`Use photo ${src.startsWith("data:") ? "uploaded" : src.split("/").pop()}`}
            className={`relative h-14 w-14 overflow-hidden rounded ${value === src ? "ring-2 ring-rose ring-offset-2 ring-offset-surface" : "opacity-75 hover:opacity-100"}`}
          >
            <Image src={src} alt="" fill sizes="56px" className="object-cover" />
          </button>
        ))}
        {list.length > 7 && (
          <button type="button" onClick={() => setShowAll(!showAll)} className="h-14 rounded border border-line px-3 text-[11px] font-bold text-muted hover:text-rose-ink">
            {showAll ? "Fewer" : `+${list.length - 7} more`}
          </button>
        )}
        <button type="button" onClick={() => fileRef.current?.click()} className="h-14 rounded border border-dashed border-line-strong px-3 text-[11px] font-bold text-muted hover:border-rose-ink hover:text-rose-ink">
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
              onChange(await resizeImage(file, maxSize, 0.8));
            } catch (error) {
              toast("Photo not added", (error as Error).message);
            }
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
