import { formatPrice } from "@/lib/addons";
import type { Pricing } from "@/lib/offers";

/** Price with the old price struck through and the saving, when an offer applies. */
export default function PriceTag({ pricing, size = "md", showSave = true }: { pricing: Pricing; size?: "sm" | "md" | "lg"; showSave?: boolean }) {
  const main = { sm: "text-sm font-bold", md: "text-base font-bold", lg: "display-font text-4xl font-bold tracking-[-0.02em] sm:text-[44px]" }[size];
  const old = { sm: "text-xs", md: "text-sm", lg: "text-lg" }[size];
  const save = { sm: "text-[11px]", md: "text-xs", lg: "text-base" }[size];
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={`${main} text-ink`}>{formatPrice(pricing.price)}</span>
      {pricing.saving > 0 && (
        <>
          <span className={`${old} text-subtle line-through decoration-1`}>
            <span className="sr-only">was </span>
            {formatPrice(pricing.original)}
          </span>
          {showSave && <span className={`${save} font-bold text-sale`}>Save {formatPrice(pricing.saving)}</span>}
        </>
      )}
    </span>
  );
}
