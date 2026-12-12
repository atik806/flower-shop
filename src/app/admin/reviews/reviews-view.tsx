"use client";

import { useMemo, useState } from "react";
import { Dialog } from "@/components/dialog";
import { CloseIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { Rating } from "@/components/product-card";
import { dhakaNow, formatDate } from "@/lib/delivery";
import { saveShopData, useShopData, type ShopReview } from "@/lib/shop-data";
import { toast } from "@/lib/shop-state";
import { Button, Card, Field, inputClass, PageHeader, Switch } from "../ui";

const blank = (product: string): ShopReview => ({ id: "", product, name: "", area: "", rating: 5, date: dhakaNow().date, title: "", body: "", occasion: "" });

function ReviewForm({ review, onClose }: { review: ShopReview; onClose: () => void }) {
  const data = useShopData();
  const [draft, setDraft] = useState(review);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (patch: Partial<ShopReview>) => setDraft((d) => ({ ...d, ...patch }));
  const isNew = !review.id;

  const submit = () => {
    const e: Record<string, string> = {};
    if (!draft.name.trim()) e.name = "Add the customer's name.";
    if (!draft.title.trim()) e.title = "Add a short title.";
    if (draft.body.trim().length < 10) e.body = "Write the review (at least 10 characters).";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) e.date = "Pick a date.";
    setErrors(e);
    if (Object.keys(e).length) return;
    const clean = { ...draft, name: draft.name.trim(), title: draft.title.trim(), body: draft.body.trim(), area: draft.area.trim(), occasion: draft.occasion.trim() };
    const reviews = isNew ? [{ ...clean, id: `r-${Date.now().toString(36)}` }, ...data.reviews] : data.reviews.map((r) => (r.id === review.id ? clean : r));
    if (!saveShopData({ reviews })) return toast("Couldn't save", "Browser storage is full.");
    toast(isNew ? "Review added" : "Review saved");
    onClose();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <h2 className="display-font text-2xl font-bold text-ink">{isNew ? "Add a review" : "Edit review"}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-muted hover:bg-blush">
          <CloseIcon />
        </button>
      </div>
      <div className="grid flex-1 content-start gap-4 overflow-y-auto p-6 sm:grid-cols-2">
        <Field label="Customer name" error={errors.name}>
          <input value={draft.name} maxLength={40} onChange={(e) => set({ name: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Area">
          <input value={draft.area} maxLength={40} onChange={(e) => set({ area: e.target.value })} placeholder="e.g. Gulshan" className={inputClass} />
        </Field>
        <Field label="Product">
          <select value={draft.product} onChange={(e) => set({ product: e.target.value })} className={inputClass}>
            {data.products.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Occasion">
          <input value={draft.occasion} maxLength={30} onChange={(e) => set({ occasion: e.target.value })} placeholder="e.g. Birthday" className={inputClass} />
        </Field>
        <Field label="Stars">
          <select value={draft.rating} onChange={(e) => set({ rating: Number(e.target.value) })} className={inputClass}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {"★".repeat(n)} ({n})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date" error={errors.date}>
          <input type="date" value={draft.date} onChange={(e) => set({ date: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Title" error={errors.title} className="sm:col-span-2">
          <input value={draft.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Review" error={errors.body} className="sm:col-span-2">
          <textarea value={draft.body} rows={4} maxLength={500} onChange={(e) => set({ body: e.target.value })} className={`${inputClass} resize-y`} />
        </Field>
        <div className="flex items-center justify-between gap-4 sm:col-span-2">
          <span>
            <span className="block text-sm font-semibold text-ink">Shown in the shop</span>
            <span className="block text-[11px] text-subtle">Off = kept here but hidden from customers.</span>
          </span>
          <Switch checked={!draft.hidden} onChange={(on) => set({ hidden: !on })} label="Shown in the shop" />
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-line bg-paper px-6 py-4">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={submit}>{isNew ? "Add review" : "Save review"}</Button>
      </div>
    </div>
  );
}

export default function ReviewsView() {
  const data = useShopData();
  const [editing, setEditing] = useState<ShopReview | null>(null);
  const [deleting, setDeleting] = useState<ShopReview | null>(null);
  const [query, setQuery] = useState("");
  const [product, setProduct] = useState("all");
  const productName = (slug: string) => data.products.find((p) => p.slug === slug)?.name ?? "Removed product";
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...data.reviews]
      .filter((r) => (product === "all" || r.product === product) && (!q || `${r.name} ${r.title} ${r.body} ${r.area}`.toLowerCase().includes(q)))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.reviews, query, product]);
  const shown = data.reviews.filter((r) => !r.hidden).length;

  const update = (id: string, patch: Partial<ShopReview>) => saveShopData({ reviews: data.reviews.map((r) => (r.id === id ? { ...r, ...patch } : r)) });

  return (
    <>
      <PageHeader
        title="Reviews"
        text={`${data.reviews.length} reviews, ${shown} shown in the shop. They appear on product pages and in the home page reviews strip.`}
        actions={
          <Button onClick={() => setEditing(blank(data.products[0]?.slug ?? ""))}>
            <PlusIcon size={14} /> Add review
          </Button>
        }
      />
      <Card>
        <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_240px]">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, title or text" aria-label="Search reviews" className={inputClass} />
          <select value={product} onChange={(e) => setProduct(e.target.value)} aria-label="Filter by product" className={inputClass}>
            <option value="all">All products</option>
            {data.products.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        {list.length === 0 ? (
          <p className="py-10 text-center text-sm text-subtle">No reviews match.</p>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((review) => (
              <li key={review.id} className={`flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between ${review.hidden ? "opacity-55" : ""}`}>
                <button type="button" onClick={() => setEditing(review)} className="min-w-0 flex-1 text-left">
                  <span className="flex flex-wrap items-center gap-2">
                    <Rating value={review.rating} />
                    <span className="text-xs text-subtle">{formatDate(review.date)}</span>
                    {review.hidden && <span className="rounded-full bg-line px-2 py-0.5 text-[10px] font-bold text-muted">Hidden</span>}
                  </span>
                  <span className="mt-1.5 block font-semibold text-ink">{review.title}</span>
                  <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{review.body}</span>
                  <span className="mt-1 block text-xs text-subtle">
                    {review.name}
                    {review.area && ` · ${review.area}`} · {productName(review.product)}
                  </span>
                </button>
                <span className="flex shrink-0 items-center gap-2">
                  <Switch checked={!review.hidden} onChange={(on) => update(review.id, { hidden: !on })} label={`Show review by ${review.name}`} />
                  <Button variant="ghost" onClick={() => setEditing(review)}>
                    Edit
                  </Button>
                  <button type="button" onClick={() => setDeleting(review)} aria-label={`Delete review by ${review.name}`} className="rounded p-2 text-rose-ink hover:bg-blush">
                    <TrashIcon size={16} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Dialog open={!!editing} onClose={() => setEditing(null)} label="Review" variant="right" className="flex flex-col sm:!w-[600px] sm:!max-w-[92vw]">
        {editing && <ReviewForm key={editing.id || "new"} review={editing} onClose={() => setEditing(null)} />}
      </Dialog>
      <Dialog open={!!deleting} onClose={() => setDeleting(null)} label="Delete review" variant="top" className="rounded-lg p-6">
        <h2 className="display-font text-2xl font-bold text-ink">Delete this review?</h2>
        <p className="mt-3 text-sm text-muted">&ldquo;{deleting?.title}&rdquo; by {deleting?.name} will be removed. To keep it but stop showing it, switch it off instead.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              saveShopData({ reviews: data.reviews.filter((r) => r.id !== deleting?.id) });
              toast("Review deleted");
              setDeleting(null);
            }}
          >
            Delete
          </Button>
        </div>
      </Dialog>
    </>
  );
}
