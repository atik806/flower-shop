"use client";

import Image from "next/image";
import { collection, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";
import { Dialog } from "@/components/dialog";
import { CloseIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { productTypes, typeLabel } from "@/lib/catalog";
import { couponStatus, couponText, isValidCode, newCoupon, normalizeCode, normalizeCoupon, type Coupon, type CouponStatus } from "@/lib/coupons";
import { formatDate } from "@/lib/delivery";
import { db } from "@/lib/firebase/client";
import { apiError, apiFetch } from "@/lib/firebase/fetch";
import { useShopData } from "@/lib/shop-data";
import { toast } from "@/lib/shop-state";
import { Button, Card, Field, inputClass, PageHeader, Switch } from "../ui";

const statusStyle: Record<CouponStatus, [string, string]> = {
  live: ["Live", "bg-sage text-sage-ink"],
  scheduled: ["Scheduled", "bg-[#e3e8f4] text-[#3d5385]"],
  ended: ["Ended", "bg-line text-muted"],
  off: ["Off", "bg-line text-muted"],
  "used-up": ["Used up", "bg-line text-muted"],
};

function randomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return `PG${Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => letters[b % letters.length]).join("")}`;
}

function useCoupons() {
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  useEffect(
    () =>
      onSnapshot(
        collection(db, "coupons"),
        (snap) => setCoupons(snap.docs.map((d) => normalizeCoupon({ ...(d.data() as Coupon), code: d.id })).sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
        (error) => {
          console.error("[coupons]", error);
          setCoupons([]);
        },
      ),
    [],
  );
  return coupons;
}

function audience(coupon: Coupon) {
  if (coupon.welcome) return "New accounts (welcome gift)";
  return coupon.signedInOnly ? "Signed-in customers" : "Everyone, including guests";
}

function limitsText(coupon: Coupon) {
  const parts = [];
  if (coupon.minSubtotal > 0) parts.push(`min ৳${coupon.minSubtotal.toLocaleString("en-IN")}`);
  if (coupon.perUserLimit > 0) parts.push(`${coupon.perUserLimit}× per account`);
  if (coupon.totalLimit > 0) parts.push(`${coupon.totalLimit} uses in total`);
  return parts.join(" · ") || "No limits";
}

function CouponForm({ coupon, existing, onClose }: { coupon: Coupon; existing: Coupon[]; onClose: () => void }) {
  const data = useShopData();
  const [draft, setDraft] = useState(coupon);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<Coupon>) => setDraft((d) => ({ ...d, ...patch }));
  const isNew = !coupon.code;
  const matches = data.products.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()));
  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

  const submit = async () => {
    const code = normalizeCode(draft.code);
    const e: Record<string, string> = {};
    if (!isValidCode(code)) e.code = "3–24 letters or numbers (dashes and underscores allowed), e.g. EID20.";
    if (!draft.description.trim()) e.description = "Say what the code gives, e.g. 20% off for Eid.";
    if (draft.kind === "percent" && !(draft.value >= 1 && draft.value <= 90)) e.value = "Use a percentage from 1 to 90.";
    if (draft.kind === "amount" && !(draft.value >= 1)) e.value = "Enter the taka amount off.";
    if (draft.scope === "types" && draft.types.length === 0) e.scope = "Pick at least one product type.";
    if (draft.scope === "products" && draft.products.length === 0) e.scope = "Pick at least one product.";
    if (draft.startDate && draft.endDate && draft.endDate < draft.startDate) e.dates = "The end date is before the start date.";
    if (draft.welcome && existing.some((c) => c.welcome && c.enabled && c.code !== coupon.code)) e.welcome = "Another coupon is already the welcome gift. Turn that one off first.";
    setErrors(e);
    if (Object.keys(e).length) return;

    const clean: Coupon = {
      ...draft,
      code,
      description: draft.description.trim(),
      value: Math.round(draft.value),
      maxDiscount: Math.max(0, Math.round(draft.maxDiscount || 0)),
      minSubtotal: Math.max(0, Math.round(draft.minSubtotal || 0)),
      perUserLimit: draft.welcome ? 1 : Math.max(0, Math.round(draft.perUserLimit || 0)),
      totalLimit: Math.max(0, Math.round(draft.totalLimit || 0)),
      signedInOnly: draft.welcome || draft.signedInOnly,
      createdAt: draft.createdAt || new Date().toISOString(),
    };
    setSaving(true);
    try {
      // usedCount is only ever changed by the order server.
      const { usedCount, ...rest } = clean;
      void usedCount;
      const { ok, status, data } = isNew
        ? await apiFetch("/api/admin/coupons", { method: "POST", json: rest })
        : await apiFetch(`/api/admin/coupons/${encodeURIComponent(code)}`, { method: "PATCH", json: rest });
      if (!ok) {
        const message = apiError(data, "Please try again.");
        if (status === 409 && message.includes("already exists")) setErrors({ code: message });
        else if (status === 409) setErrors({ welcome: message });
        else toast("Couldn't save the coupon", message);
        return;
      }
      toast(isNew ? "Coupon created" : "Coupon saved", `${code}: ${couponText(clean)}`);
      onClose();
    } catch (error) {
      console.error(error);
      toast("Couldn't save the coupon", "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <h2 className="display-font text-2xl font-bold text-ink">{isNew ? "New coupon" : `Edit ${coupon.code}`}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-muted hover:bg-blush">
          <CloseIcon />
        </button>
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto p-6">
        <Field label="Code" hint="What customers type at checkout. Letters and numbers; not case-sensitive." error={errors.code}>
          <div className="flex gap-2">
            <input value={draft.code} disabled={!isNew} maxLength={24} onChange={(e) => set({ code: e.target.value.toUpperCase() })} placeholder="EID20" className={`${inputClass} font-mono uppercase`} />
            {isNew && (
              <Button variant="ghost" onClick={() => set({ code: randomCode() })}>
                Generate
              </Button>
            )}
          </div>
        </Field>
        <Field label="Description" hint="Shown to customers when the code is applied and in their coupon list." error={errors.description}>
          <input value={draft.description} maxLength={80} onChange={(e) => set({ description: e.target.value })} placeholder="20% off for Eid" className={inputClass} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Discount type">
            <select value={draft.kind} onChange={(e) => set({ kind: e.target.value as Coupon["kind"], value: e.target.value === "percent" ? 10 : 200 })} className={inputClass}>
              <option value="percent">Percent off (%)</option>
              <option value="amount">Taka off the order (৳)</option>
            </select>
          </Field>
          <Field label={draft.kind === "percent" ? "Percent off" : "Taka off"} error={errors.value}>
            <input type="number" min={1} max={draft.kind === "percent" ? 90 : undefined} value={draft.value || ""} onChange={(e) => set({ value: Number(e.target.value) })} className={inputClass} />
          </Field>
          {draft.kind === "percent" && (
            <Field label="Max discount (৳)" hint="Empty = no cap.">
              <input type="number" min={0} step={50} value={draft.maxDiscount || ""} onChange={(e) => set({ maxDiscount: Number(e.target.value) })} className={inputClass} />
            </Field>
          )}
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Applies to</p>
          <div role="radiogroup" aria-label="Applies to" className="mt-2 grid gap-2 sm:grid-cols-3">
            {([
              ["all", "Whole basket"],
              ["types", "Product types"],
              ["products", "Chosen products"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={draft.scope === value}
                onClick={() => set({ scope: value })}
                className={`rounded-md border px-3 py-2.5 text-sm font-semibold ${draft.scope === value ? "border-rose bg-blush text-rose-ink" : "border-line bg-surface text-ink hover:border-rose-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {draft.scope === "types" && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {productTypes.map((t) => (
                <button
                  key={t.slug}
                  type="button"
                  aria-pressed={draft.types.includes(t.slug)}
                  onClick={() => set({ types: toggle(draft.types, t.slug) })}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${draft.types.includes(t.slug) ? "border-rose bg-rose text-white" : "border-line text-muted hover:border-rose-ink"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
          {draft.scope === "products" && (
            <div className="mt-3 rounded-md border border-line">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" aria-label="Search products" className="w-full border-b border-line bg-transparent px-3.5 py-2.5 text-sm outline-none" />
              <ul className="max-h-60 overflow-y-auto p-1">
                {matches.map((p) => (
                  <li key={p.slug}>
                    <label className="flex cursor-pointer items-center gap-3 rounded px-2.5 py-2 hover:bg-blush-soft">
                      <input type="checkbox" checked={draft.products.includes(p.slug)} onChange={() => set({ products: toggle(draft.products, p.slug) })} className="h-4 w-4 accent-[var(--rose)]" />
                      <Image src={p.images[0]} alt="" width={28} height={34} className="h-[34px] w-7 rounded object-cover" />
                      <span className="flex-1 text-sm text-ink">{p.name}</span>
                      <span className="text-xs text-subtle">{typeLabel(p.type)}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {errors.scope && <p className="mt-1 text-xs font-semibold text-rose-ink">{errors.scope}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Minimum spend (৳)" hint="On eligible items. Empty = none.">
            <input type="number" min={0} step={100} value={draft.minSubtotal || ""} onChange={(e) => set({ minSubtotal: Number(e.target.value) })} className={inputClass} />
          </Field>
          <Field label="Uses per account" hint="Empty = unlimited. Needs sign-in.">
            <input type="number" min={0} disabled={draft.welcome} value={draft.welcome ? 1 : draft.perUserLimit || ""} onChange={(e) => set({ perUserLimit: Number(e.target.value) })} className={inputClass} />
          </Field>
          <Field label="Total uses" hint={`Empty = unlimited.${coupon.usedCount ? ` Used ${coupon.usedCount} so far.` : ""}`}>
            <input type="number" min={0} value={draft.totalLimit || ""} onChange={(e) => set({ totalLimit: Number(e.target.value) })} className={inputClass} />
          </Field>
        </div>

        <div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Starts" hint="Empty = starts now.">
              <input type="date" value={draft.startDate} onChange={(e) => set({ startDate: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Ends" hint="Empty = no end date. Includes this whole day.">
              <input type="date" value={draft.endDate} onChange={(e) => set({ endDate: e.target.value })} className={inputClass} />
            </Field>
          </div>
          {errors.dates && <p className="mt-1 text-xs font-semibold text-rose-ink">{errors.dates}</p>}
        </div>

        <div className="space-y-4 rounded-lg bg-cream p-4">
          <SwitchRow label="Signed-in customers only" text="Guests are asked to sign in with Google to use it." checked={draft.signedInOnly || draft.welcome} disabled={draft.welcome} onChange={(signedInOnly) => set({ signedInOnly })} />
          <SwitchRow label="Show in “My coupons”" text="Signed-in customers see it in their account and can tap to use it." checked={draft.inWallet} onChange={(inWallet) => set({ inWallet })} />
          <SwitchRow label="Welcome gift" text="Every new account gets this code once, on first sign-in. One use per account." checked={draft.welcome} onChange={(welcome) => set({ welcome })} />
          {errors.welcome && <p className="text-xs font-semibold text-rose-ink">{errors.welcome}</p>}
          <SwitchRow label="Coupon on" text="Off = saved, but the code doesn't work." checked={draft.enabled} onChange={(enabled) => set({ enabled })} />
        </div>
        <p className="text-[11px] leading-5 text-subtle">Coupons come off the item total after any offers. Delivery charges are never discounted. One coupon per order.</p>
      </div>
      <div className="flex justify-end gap-2 border-t border-line bg-paper px-6 py-4">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={() => void submit()} disabled={saving}>
          {saving ? "Saving…" : isNew ? "Create coupon" : "Save coupon"}
        </Button>
      </div>
    </div>
  );
}

function SwitchRow({ label, text, checked, onChange, disabled }: { label: string; text: string; checked: boolean; onChange: (next: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        <span className="block text-[11px] text-subtle">{text}</span>
      </span>
      <Switch checked={checked} onChange={onChange} label={label} disabled={disabled} />
    </div>
  );
}

export default function CouponsView() {
  const coupons = useCoupons();
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [deleting, setDeleting] = useState<Coupon | null>(null);
  const live = (coupons ?? []).filter((c) => couponStatus(c) === "live");
  const used = (coupons ?? []).reduce((sum, c) => sum + c.usedCount, 0);

  return (
    <>
      <PageHeader
        title="Coupons"
        text={`${live.length} live code${live.length === 1 ? "" : "s"}, used ${used} time${used === 1 ? "" : "s"} in total. Customers type a code at checkout; you choose who can use it and how often.`}
        actions={
          <Button onClick={() => setEditing(newCoupon())}>
            <PlusIcon size={14} /> New coupon
          </Button>
        }
      />
      {coupons === null ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="skeleton h-48 rounded-lg" />
          <div className="skeleton h-48 rounded-lg" />
        </div>
      ) : coupons.length === 0 ? (
        <Card>
          <p className="py-10 text-center text-sm text-subtle">No coupons yet. Create one to give customers a code.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {coupons.map((coupon) => {
            const status = couponStatus(coupon);
            return (
              <Card key={coupon.code} className={status === "live" || status === "scheduled" ? "" : "opacity-70"}>
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => setEditing(coupon)} className="min-w-0 text-left">
                    <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-bold ${statusStyle[status][1]}`}>{statusStyle[status][0]}</span>
                    {coupon.welcome && <span className="ml-1.5 inline-block rounded-full bg-blush px-2.5 py-1 text-[11px] font-bold text-rose-ink">Welcome gift</span>}
                    <span className="mt-2 block font-mono text-2xl font-bold tracking-wider text-ink">{coupon.code}</span>
                    <span className="mt-1 block text-lg font-bold text-sale">{couponText(coupon)}</span>
                    <span className="mt-0.5 block text-xs text-subtle">{coupon.description}</span>
                  </button>
                  <Switch
                    checked={coupon.enabled}
                    onChange={(enabled) =>
                      apiFetch(`/api/admin/coupons/${encodeURIComponent(coupon.code)}`, { method: "PATCH", json: { enabled } }).then(
                        ({ ok, data }) => (ok ? toast(`${coupon.code} ${enabled ? "turned on" : "turned off"}`) : toast("Couldn't update the coupon", apiError(data))),
                        () => toast("Couldn't update the coupon", "Please try again."),
                      )
                    }
                    label={`${coupon.code} on`}
                  />
                </div>
                <dl className="mt-4 space-y-1.5 text-sm">
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-subtle">Who</dt>
                    <dd className="text-ink">{audience(coupon)}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-subtle">Limits</dt>
                    <dd className="text-ink">{limitsText(coupon)}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-subtle">Dates</dt>
                    <dd className="text-ink">
                      {coupon.startDate ? formatDate(coupon.startDate) : "Now"} → {coupon.endDate ? formatDate(coupon.endDate) : "no end date"}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-subtle">Used</dt>
                    <dd className="text-ink">
                      {coupon.usedCount}
                      {coupon.totalLimit > 0 ? ` of ${coupon.totalLimit}` : ""} time{coupon.usedCount === 1 ? "" : "s"}
                    </dd>
                  </div>
                </dl>
                <div className="mt-5 flex gap-2">
                  <Button variant="ghost" onClick={() => setEditing(coupon)}>
                    Edit
                  </Button>
                  <button type="button" onClick={() => setDeleting(coupon)} aria-label={`Delete ${coupon.code}`} className="rounded p-2 text-rose-ink hover:bg-blush">
                    <TrashIcon size={16} />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={!!editing} onClose={() => setEditing(null)} label="Coupon" variant="right" className="flex flex-col sm:!w-[620px] sm:!max-w-[92vw]">
        {editing && <CouponForm key={editing.code || "new"} coupon={editing} existing={coupons ?? []} onClose={() => setEditing(null)} />}
      </Dialog>
      <Dialog open={!!deleting} onClose={() => setDeleting(null)} label="Delete coupon" variant="top" className="rounded-lg p-6">
        <h2 className="display-font text-2xl font-bold text-ink">Delete {deleting?.code}?</h2>
        <p className="mt-3 text-sm text-muted">The code stops working straight away. Orders that already used it keep their discount. To pause it instead, switch it off.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              const code = deleting?.code;
              setDeleting(null);
              if (code)
                apiFetch(`/api/admin/coupons/${encodeURIComponent(code)}`, { method: "DELETE" }).then(
                  ({ ok, data }) => (ok ? toast("Coupon deleted") : toast("Couldn't delete the coupon", apiError(data))),
                  () => toast("Couldn't delete the coupon", "Please try again."),
                );
            }}
          >
            Delete
          </Button>
        </div>
      </Dialog>
    </>
  );
}
