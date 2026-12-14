"use client";

import type { ReactNode } from "react";
import { formatPrice } from "@/lib/addons";
import type { OrderStatus } from "@/lib/shop-state";

export const inputClass =
  "w-full rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-rose-ink disabled:opacity-60";

export function PageHeader({ title, text, actions }: { title: string; text?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display-font text-3xl font-bold tracking-[-0.02em] text-ink sm:text-4xl">{title}</h1>
        {text && <p className="mt-2 max-w-[640px] text-sm text-muted">{text}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, text, children, className = "", actions }: { title?: string; text?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={`rounded-lg border border-line bg-surface p-5 sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-base font-bold text-ink">{title}</h2>}
            {text && <p className="mt-1 text-xs leading-5 text-subtle">{text}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

/** Accessible on/off switch. */
export function Switch({ checked, onChange, label, disabled = false, size = "md" }: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean; size?: "md" | "lg" }) {
  const track = size === "lg" ? "h-8 w-14" : "h-6 w-11";
  const knob = size === "lg" ? "h-6 w-6" : "h-4 w-4";
  const shift = size === "lg" ? "translate-x-6" : "translate-x-5";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex shrink-0 items-center rounded-full p-1 transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50 ${track} ${checked ? "bg-sage-ink" : "bg-line-strong"}`}
    >
      <span className={`block rounded-full bg-white shadow transition-transform duration-300 ${knob} ${checked ? shift : "translate-x-0"}`} />
    </button>
  );
}

export function Field({ label, hint, error, children, className = "" }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">{label}</span>
      <span className="mt-1.5 block">{children}</span>
      {error ? <span data-field-error className="mt-1 block text-xs font-semibold text-rose-ink">{error}</span> : hint ? <span className="mt-1 block text-[11px] text-subtle">{hint}</span> : null}
    </label>
  );
}

export function Button({
  children,
  onClick,
  variant = "primary",
  type = "button",
  disabled,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger";
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  const styles = {
    primary: "bg-rose text-white hover:bg-rose-dark",
    ghost: "border border-line-strong text-ink hover:border-rose-ink hover:text-rose-ink",
    danger: "border border-rose-ink/40 text-rose-ink hover:bg-blush",
  }[variant];
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`press inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-xs font-bold uppercase tracking-[0.1em] transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}>
      {children}
    </button>
  );
}

export const statusLabels = ["Placed", "Arranging", "Out for delivery", "Delivered"] as const;
const statusTones = ["bg-blush text-rose-ink", "bg-[#f8e6d3] text-[#8a5a1c]", "bg-[#e3e8f4] text-[#3d5385]", "bg-sage text-sage-ink"];

export function StatusPill({ status }: { status: OrderStatus }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${statusTones[status]}`}>{statusLabels[status]}</span>;
}

export function Stat({ label, value, detail }: { label: string; value: string | number; detail?: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-5">
      <p className="text-xs text-subtle">{label}</p>
      <p className="display-font mt-2 text-3xl font-bold text-ink">{typeof value === "number" ? value.toLocaleString("en-IN") : value}</p>
      {detail && <p className="mt-1.5 text-[11px] text-sage-ink">{detail}</p>}
    </div>
  );
}

export const money = formatPrice;
