"use client";

import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { HeartIcon, StarIcon, TruckIcon } from "@/components/icons";
import { formatPrice } from "@/lib/addons";
import { fromPrice } from "@/lib/catalog";
import type { AdminProduct } from "@/lib/shop-data";
import { toast, toggleWishlist, wishlistStore } from "@/lib/shop-state";

export function Rating({ value, count, size = 13 }: { value: number; count?: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`Rated ${value} out of 5${count ? ` from ${count} reviews` : ""}`}>
      <span className="flex text-[#c98a3e]">
        {Array.from({ length: 5 }, (_, index) => (
          <StarIcon key={index} size={size} className={index < Math.round(value) ? "" : "opacity-25"} />
        ))}
      </span>
      <span className="text-xs text-subtle">
        {value.toFixed(1)}
        {count !== undefined && ` (${count})`}
      </span>
    </span>
  );
}

export function WishlistButton({ slug, name, className = "" }: { slug: string; name: string; className?: string }) {
  const saved = wishlistStore.use().includes(slug);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      onClick={(event) => {
        event.preventDefault();
        const added = toggleWishlist(slug);
        toast(added ? "Saved to your wishlist" : "Removed from wishlist", name);
      }}
      className={`press flex h-9 w-9 items-center justify-center rounded-full shadow-sm backdrop-blur ${saved ? "bg-rose text-white" : "bg-white/90 text-rose hover:bg-rose hover:text-white"} ${className}`}
    >
      <HeartIcon key={String(saved)} size={17} fill={saved ? "currentColor" : "none"} className={saved ? "animate-pop" : ""} />
    </button>
  );
}

export default function ProductCard({ product, priority = false }: { product: AdminProduct; priority?: boolean }) {
  const [main, hover] = product.images;
  return (
    <article className="group relative">
      <Link href={`/product/${product.slug}`} className="block" aria-label={`${product.name}, from ${formatPrice(fromPrice(product))}`}>
        <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-cream shadow-[0_10px_30px_rgba(70,50,40,0.07)]">
          <ViewTransition name={`product-${product.slug}`} share="morph" default="none">
            <Image
              src={main}
              alt={product.name}
              fill
              priority={priority}
              sizes="(min-width: 1024px) 290px, (min-width: 640px) 45vw, 50vw"
              className="object-cover transition duration-[900ms] ease-out group-hover:scale-[1.06]"
            />
          </ViewTransition>
          {hover && (
            <Image src={hover} alt="" fill sizes="(min-width: 1024px) 290px, 45vw" className="object-cover opacity-0 transition duration-700 group-hover:opacity-100" />
          )}
          {product.soldOut && (
            <span className="absolute inset-0 flex items-center justify-center bg-paper/55">
              <span className="rounded-full bg-ink px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-paper">Sold out</span>
            </span>
          )}
          {product.badge && (
            <span className="absolute left-3 top-3 rounded-full bg-white/92 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8f4253] shadow-sm">{product.badge}</span>
          )}
          <span className="absolute inset-x-3 bottom-3 flex translate-y-0 items-center justify-center gap-2 bg-white/95 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4a3b36] opacity-100 shadow-sm transition duration-300 md:translate-y-3 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100">
            {product.soldOut ? "See details" : <>Choose &amp; send</>}
          </span>
        </div>
        <div className="pt-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
            <h3 className="display-font text-[18px] font-semibold leading-tight text-ink">{product.name}</h3>
            <p className="shrink-0 text-sm text-muted">
              from <span className="font-bold text-ink">{formatPrice(fromPrice(product))}</span>
            </p>
          </div>
          <p className="mt-1 text-xs text-subtle">{product.tagline}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <Rating value={product.rating} count={product.reviewCount} size={12} />
            {product.sameDay ? (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-sage-ink">
                <TruckIcon size={14} /> Same day
              </span>
            ) : (
              <span className="text-[11px] text-subtle">Next day</span>
            )}
          </div>
        </div>
      </Link>
      <WishlistButton slug={product.slug} name={product.name} className="absolute right-3 top-3" />
    </article>
  );
}
