"use client";

import Image from "next/image";
import Link from "next/link";
import { Dialog } from "@/components/dialog";
import { BagIcon, CloseIcon, MinusIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { formatPrice, getAddon } from "@/lib/addons";
import { getProduct, products } from "@/lib/catalog";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/delivery";
import { cartCount, cartOpenStore, cartStore, cartSubtotal, linePrice, removeLine, toastStore, updateLine, type CartLine } from "@/lib/shop-state";

export function QtyStepper({ line, compact = false }: { line: CartLine; compact?: boolean }) {
  const size = compact ? "h-8 w-8" : "h-10 w-10";
  return (
    <div className="inline-flex items-center rounded-full border border-line">
      <button type="button" aria-label="Decrease quantity" disabled={line.qty <= 1} onClick={() => updateLine(line.id, { qty: line.qty - 1 })} className={`${size} flex items-center justify-center rounded-full text-muted hover:text-rose-ink disabled:opacity-35`}>
        <MinusIcon size={14} />
      </button>
      <span key={line.qty} aria-live="polite" className="animate-tick w-6 text-center text-sm font-bold">
        {line.qty}
      </span>
      <button type="button" aria-label="Increase quantity" disabled={line.qty >= 10} onClick={() => updateLine(line.id, { qty: line.qty + 1 })} className={`${size} flex items-center justify-center rounded-full text-muted hover:text-rose-ink disabled:opacity-35`}>
        <PlusIcon size={14} />
      </button>
    </div>
  );
}

export function LineSummary({ line, onNavigate }: { line: CartLine; onNavigate?: () => void }) {
  const product = getProduct(line.slug);
  if (!product) return null;
  const size = product.sizes.find((s) => s.id === line.sizeId);
  return (
    <div className="flex gap-4">
      <Link href={`/product/${product.slug}`} onClick={onNavigate} className="shrink-0">
        <Image src={product.images[0]} alt={product.name} width={88} height={104} className="h-[104px] w-[88px] rounded object-cover" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-3">
          <Link href={`/product/${product.slug}`} onClick={onNavigate} className="display-font font-semibold text-ink hover:text-rose-ink">
            {product.name}
          </Link>
          <p className="shrink-0 text-sm font-bold text-ink">{formatPrice(linePrice(line) * line.qty)}</p>
        </div>
        <p className="mt-0.5 text-xs text-subtle">
          {size?.label} · {size?.detail}
        </p>
        {line.addons.length > 0 && <p className="mt-1 text-xs text-subtle">+ {line.addons.map((id) => getAddon(id)?.name).join(", ")}</p>}
        {line.message && <p className="mt-1 line-clamp-1 text-xs italic text-muted">“{line.message}”</p>}
        <div className="mt-3 flex items-center justify-between">
          <QtyStepper line={line} compact />
          <button type="button" onClick={() => removeLine(line.id)} className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-subtle hover:text-rose-ink">
            <TrashIcon size={14} /> Remove
          </button>
        </div>
      </div>
    </div>
  );
}

export function FreeDeliveryBar({ subtotal }: { subtotal: number }) {
  const left = FREE_DELIVERY_THRESHOLD - subtotal;
  const pct = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);
  return (
    <div className="rounded-md bg-blush-soft p-4">
      <p className="text-xs text-ink">{left > 0 ? <>Add <strong>{formatPrice(left)}</strong> more for free delivery in Dhaka city.</> : <>You&apos;ve unlocked <strong>free delivery</strong> in Dhaka city.</>}</p>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-rose transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function CartDrawer() {
  const open = cartOpenStore.use();
  const lines = cartStore.use();
  const close = () => cartOpenStore.set(false);
  const subtotal = cartSubtotal(lines);
  const upsell = products.filter((p) => p.type === "combos" && !lines.some((l) => l.slug === p.slug)).slice(0, 2);

  return (
    <Dialog open={open} onClose={close} label="Your basket" variant="right" className="flex flex-col">
      <div className="flex items-center justify-between border-b border-line px-6 py-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-ink">Your basket</p>
          <h2 className="display-font mt-0.5 text-2xl font-bold text-ink">
            {cartCount(lines)} {cartCount(lines) === 1 ? "item" : "items"}
          </h2>
        </div>
        <button onClick={close} aria-label="Close basket" className="rounded-full p-2 text-muted hover:bg-blush">
          <CloseIcon />
        </button>
      </div>
      {lines.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-blush text-rose-ink">
            <BagIcon size={28} />
          </span>
          <p className="display-font mt-5 text-xl font-semibold text-ink">Your basket is empty</p>
          <p className="mt-2 text-sm text-muted">Find something lovely to send today.</p>
          <Link href="/shop" onClick={close} className="press mt-6 bg-rose px-6 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark">
            Shop flowers
          </Link>
        </div>
      ) : (
        <>
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            <FreeDeliveryBar subtotal={subtotal} />
            <ul className="divide-y divide-line">
              {lines.map((line) => (
                <li key={line.id} className="animate-fade py-5 first:pt-1">
                  <LineSummary line={line} onNavigate={close} />
                </li>
              ))}
            </ul>
            {upsell.length > 0 && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-ink">Make it extra special</p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {upsell.map((product) => (
                    <Link key={product.slug} href={`/product/${product.slug}`} onClick={close} className="group rounded-md border border-line p-2 hover:border-rose-ink">
                      <div className="relative aspect-square overflow-hidden rounded">
                        <Image src={product.images[0]} alt="" fill sizes="180px" className="object-cover transition duration-500 group-hover:scale-105" />
                      </div>
                      <p className="mt-2 text-xs font-semibold text-ink">{product.name}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="border-t border-line bg-paper px-6 py-5">
            <div className="flex justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <strong key={subtotal} className="animate-tick text-ink">
                {formatPrice(subtotal)}
              </strong>
            </div>
            <p className="mt-1 text-xs text-subtle">Delivery date, time and fees are set at checkout.</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Link href="/cart" onClick={close} className="press border border-line-strong py-3.5 text-center text-xs font-bold uppercase tracking-[0.12em] text-ink hover:border-rose-ink hover:text-rose-ink">
                View basket
              </Link>
              <Link href="/checkout" onClick={close} className="press bg-rose py-3.5 text-center text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-rose-dark">
                Checkout
              </Link>
            </div>
          </div>
        </>
      )}
    </Dialog>
  );
}

function Toaster() {
  const toasts = toastStore.use();
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-5 left-1/2 z-[70] flex w-[min(380px,92vw)] -translate-x-1/2 flex-col gap-2 sm:left-auto sm:right-5 sm:translate-x-0">
      {toasts.map((item) => (
        <div key={item.id} role="status" className="animate-toast pointer-events-auto rounded-md border border-line bg-surface px-5 py-4 shadow-[0_16px_40px_rgba(60,35,30,0.18)]">
          <p className="text-sm font-bold text-ink">{item.title}</p>
          {item.body && <p className="mt-1 text-xs text-muted">{item.body}</p>}
        </div>
      ))}
    </div>
  );
}

export default function Overlays() {
  return (
    <>
      <CartDrawer />
      <Toaster />
    </>
  );
}
