"use client";

import Link from "next/link";
import { BagIcon, ShieldIcon } from "@/components/icons";
import { FreeDeliveryBar, LineSummary } from "@/components/overlays";
import ProductCard from "@/components/product-card";
import { formatPrice } from "@/lib/addons";
import { useShopData, visibleProducts } from "@/lib/shop-data";
import { cartCount, cartSavings, cartStore, cartSubtotal, updateLine } from "@/lib/shop-state";
import { useHydrated } from "@/lib/store";

export default function CartView() {
  const hydrated = useHydrated();
  const lines = cartStore.use();
  const data = useShopData();
  const subtotal = cartSubtotal(lines, data);
  const savings = cartSavings(lines, data);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-[1100px] px-5 py-12" aria-busy="true">
        <div className="skeleton h-10 w-64 rounded" />
        <div className="skeleton mt-8 h-40 rounded-lg" />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-[1240px] px-5 py-20 text-center lg:px-8">
        <span className="animate-pop mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-blush text-rose-ink">
          <BagIcon size={34} />
        </span>
        <h1 className="display-font mt-6 text-4xl font-bold text-ink">Your basket is empty</h1>
        <p className="mt-3 text-sm text-muted">Something lovely is waiting to be sent.</p>
        <Link href="/shop" className="press mt-8 inline-block bg-rose px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark">Shop flowers</Link>
        <div className="mt-20 grid grid-cols-2 gap-x-4 gap-y-10 text-left sm:gap-x-6 lg:grid-cols-4">
          {[...visibleProducts(data)].sort((a, b) => b.popularity - a.popularity).slice(0, 4).map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1100px] px-5 pb-20 pt-10 lg:px-8">
      <h1 className="display-font text-4xl font-bold tracking-[-0.03em] text-ink sm:text-5xl">Your basket</h1>
      <p className="mt-2 text-sm text-muted">{cartCount(lines)} {cartCount(lines) === 1 ? "item" : "items"}</p>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
        <ul className="divide-y divide-line border-y border-line">
          {lines.map((line) => (
            <li key={line.id} className="animate-fade py-6">
              <LineSummary line={line} />
              <label className="mt-4 block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-subtle">Message card</span>
                <textarea
                  value={line.message}
                  maxLength={200}
                  rows={2}
                  onChange={(event) => updateLine(line.id, { message: event.target.value })}
                  placeholder="Add a free hand-written message"
                  className="mt-1.5 w-full resize-none rounded-md border border-line bg-surface p-3 text-sm text-ink outline-none focus:border-rose-ink"
                />
              </label>
            </li>
          ))}
        </ul>
        <aside className="h-fit space-y-5 lg:sticky lg:top-32">
          <FreeDeliveryBar subtotal={subtotal} />
          <div className="rounded-lg bg-cream p-6">
            <div className="flex justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <strong key={subtotal} className="animate-tick text-ink">{formatPrice(subtotal)}</strong>
            </div>
            {savings > 0 && <p className="mt-1 text-right text-xs font-bold text-sale">Offer savings: {formatPrice(savings)}</p>}

            <p className="mt-2 text-xs text-subtle">Delivery fee and time slot are chosen at checkout.</p>
            <Link href="/checkout" className="press mt-6 block bg-rose py-4 text-center text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark">Checkout</Link>
            <Link href="/shop" className="tap mt-3 block text-center text-xs font-semibold text-rose-ink">Continue shopping</Link>
            <p className="mt-5 flex items-center gap-2 text-[11px] text-subtle"><ShieldIcon size={15} /> Secure checkout{data.payments.bkash && " · bKash"}{data.payments.nagad && " · Nagad"}{data.payments.card && " · card"}{data.payments.cod && " · cash on delivery"}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
