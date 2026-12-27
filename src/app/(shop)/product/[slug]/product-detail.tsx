"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, ViewTransition } from "react";
import { AccordionItem } from "@/components/accordion";
import DeliveryPicker from "@/components/delivery-picker";
import { CameraIcon, CheckIcon, LeafIcon, ShieldIcon, TruckIcon, WhatsAppIcon } from "@/components/icons";
import { flyToBasket } from "@/components/motion";
import { Rating, WishlistButton } from "@/components/product-card";
import { formatPrice } from "@/lib/addons";
import { typeLabel, type Size } from "@/lib/catalog";
import { whatsappLink } from "@/lib/contact-links";
import { formatClock, formatDate } from "@/lib/delivery";
import PriceTag from "@/components/price-tag";
import { offerText } from "@/lib/offers";
import { enabledAddons, findProduct, saleSizes, sizeFor, sizePricing, useShopData } from "@/lib/shop-data";
import { addToCart, cartOpenStore, deliveryStore, linePrice, toast } from "@/lib/shop-state";

const MESSAGE_LIMIT = 200;
const shopUrl = "https://phoolghor.store";

export default function ProductDetail({ slug }: { slug: string }) {
  const data = useShopData();
  // ProductShell only renders this when the product exists.
  const product = findProduct(slug, data)!;
  const router = useRouter();
  const [imageIndex, setImageIndex] = useState(0);
  const [sizeId, setSizeId] = useState<Size["id"]>("deluxe");
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [deliveryError, setDeliveryError] = useState<string>();
  const imageRef = useRef<HTMLDivElement>(null);
  const deliveryRef = useRef<HTMLDivElement>(null);
  const delivery = deliveryStore.use();

  // Size choices off (admin): one price, no picker. The first size is what's sold.
  const sizeOptions = saleSizes(product, data);
  const size = sizeFor(product, sizeId, data);
  const showSizes = sizeOptions.length > 1;
  // Step numbers shift up when the size step is hidden.
  const step = (n: number) => (showSizes ? n : n - 1);
  const pricing = sizePricing(product, size.id, data);
  const shopAddons = enabledAddons(data);
  const availableAddons = shopAddons;
  // Drop extras the admin switched off since they were picked.
  const chosenAddons = selectedAddons.filter((id) => availableAddons.some((addon) => addon.id === id));
  const total = linePrice({ slug, sizeId: size.id, addons: chosenAddons }, data);
  const soldOut = !!product.soldOut;
  const minFee = Math.min(...data.delivery.zones.map((zone) => zone.fee));
  const freeZone = data.delivery.zones.find((zone) => zone.freeOver);
  const page = data.site.product;
  const badgeIcons = [ShieldIcon, CameraIcon, CheckIcon];
  const isPlant = product.type === "plants" || product.slug.includes("plant");
  // Built from the delivery settings so it always matches checkout.
  const midnightSlot = data.delivery.slots.find((slot) => slot.id === "midnight" && slot.enabled);
  const deliveryText = [
    `Same-day delivery across Dhaka for orders placed by ${formatClock(data.delivery.cutoffMinutes)}.`,
    `Delivery is ${data.delivery.zones.map((zone) => `${formatPrice(zone.fee)} to ${zone.label}${zone.freeOver && data.delivery.freeThreshold > 0 ? ` (free over ${formatPrice(data.delivery.freeThreshold)})` : ""}`).join(" and ")}.`,
    midnightSlot?.surcharge ? `Midnight surprise delivery is +${formatPrice(midnightSlot.surcharge)}.` : "",
    page.deliveryExtra,
  ].filter(Boolean).join(" ");

  // The link is the page's own address, so the shop can see exactly which bouquet the customer means.
  const whatsapp = data.content.contact.whatsapp.trim();
  const whatsappText = `Hi Phool Ghor! ${soldOut ? "Is this bouquet coming back" : "I'd like to order this bouquet"}: ${product.name} (${formatPrice(pricing.price)})${soldOut ? "?" : ""}\n${shopUrl}/product/${slug}`;

  const add = (thenCheckout: boolean) => {
    if (soldOut) return;
    if (!delivery.date || !delivery.slot) {
      setDeliveryError("Please choose a delivery date and time.");
      deliveryRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setDeliveryError(undefined);
    addToCart({ slug, sizeId: size.id, addons: chosenAddons, message: message.trim() });
    if (thenCheckout) {
      router.push("/checkout");
      return;
    }
    flyToBasket(imageRef.current);
    toast("Added to your basket", `${product.name} · ${size.label}${chosenAddons.length ? ` + ${chosenAddons.length} extra${chosenAddons.length > 1 ? "s" : ""}` : ""}`);
    window.setTimeout(() => cartOpenStore.set(true), 900);
  };

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16 [&>*]:min-w-0">
      {/* Gallery */}
      <div className="lg:sticky lg:top-28 lg:self-start">
        <div ref={imageRef} className="relative aspect-[4/5] overflow-hidden rounded-lg bg-cream shadow-[0_20px_50px_rgba(70,50,40,0.12)]">
          {product.images.map((src, index) =>
            index === 0 ? (
              <ViewTransition key={src} name={`product-${product.slug}`} share="morph" default="none">
                <Image src={src} alt={product.name} fill priority sizes="(min-width: 1024px) 560px, 100vw" className={`object-cover transition-opacity duration-700 ${imageIndex === index ? "opacity-100" : "opacity-0"}`} />
              </ViewTransition>
            ) : (
              <Image key={src} src={src} alt={`${product.name}, another view`} fill sizes="(min-width: 1024px) 560px, 100vw" className={`object-cover transition-opacity duration-700 ${imageIndex === index ? "opacity-100" : "opacity-0"}`} />
            ),
          )}
          {product.badge && <span className="absolute left-4 top-4 rounded-full bg-white/92 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8f4253]">{product.badge}</span>}
          <WishlistButton slug={product.slug} name={product.name} className="absolute right-4 top-4 h-11 w-11" />
        </div>
        {product.images.length > 1 && (
          <div className="mt-4 flex gap-3" role="tablist" aria-label="Product photos">
            {product.images.map((src, index) => (
              <button
                key={src}
                type="button"
                role="tab"
                aria-selected={imageIndex === index}
                aria-label={`Photo ${index + 1}`}
                onClick={() => setImageIndex(index)}
                className={`relative h-24 w-20 overflow-hidden rounded-md border-2 transition ${imageIndex === index ? "border-rose" : "border-transparent opacity-70 hover:opacity-100"}`}
              >
                <Image src={src} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
        {page.seasonalNote.trim() && (
          <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-subtle">
            <LeafIcon size={16} className="mt-0.5 shrink-0 text-sage-ink" />
            {page.seasonalNote}
          </p>
        )}
      </div>

      {/* Order builder */}
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">{typeLabel(product.type)}</p>
        <h1 className="display-font mt-2 text-4xl font-bold tracking-[-0.03em] text-ink sm:text-5xl">{product.name}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          {product.reviewCount > 0 && (
            <a href="#reviews" className="hover:opacity-80">
              <Rating value={product.rating} count={product.reviewCount} />
            </a>
          )}
          {product.sameDay && (
            <span className="flex items-center gap-1.5 rounded-full bg-sage px-3 py-1 text-[11px] font-semibold text-sage-ink">
              <TruckIcon size={14} /> Same-day available
            </span>
          )}
        </div>
        <div className="mt-5" aria-live="polite">
          <PriceTag pricing={pricing} size="lg" />
          {pricing.offer && (
            <p className="mt-1 text-xs font-semibold text-sale">
              {pricing.offer.name ? `${pricing.offer.name}: ` : ""}
              {offerText(pricing.offer)}
              {pricing.offer.endDate && ` until ${formatDate(pricing.offer.endDate, "long")}`}
            </p>
          )}
          <p className={`mt-2 flex items-center gap-2 text-sm font-semibold ${soldOut ? "text-sale" : "text-sage-ink"}`}>
            <span className={`h-2 w-2 rounded-full ${soldOut ? "bg-sale" : "bg-sage-ink"}`} aria-hidden="true" />
            {soldOut ? "Sold out" : "In stock"}
          </p>
        </div>
        <p className="mt-5 whitespace-pre-line text-[15px] leading-7 text-muted">{product.description}</p>

        {!showSizes && size.detail.trim() && <p className="mt-3 text-sm font-semibold text-ink">{size.detail}</p>}

        {showSizes && (
        <section aria-labelledby="size-heading" className="mt-8">
          <h2 id="size-heading" className="text-xs font-bold uppercase tracking-[0.16em] text-ink">1. Choose a size</h2>
          <div role="radiogroup" aria-labelledby="size-heading" className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
            {sizeOptions.map((option) => {
              const active = option.id === size.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSizeId(option.id)}
                  className={`press relative rounded-md border p-3 text-left transition sm:p-4 ${active ? "border-rose bg-blush-soft shadow-[0_0_0_1px_var(--rose)]" : "border-line bg-surface hover:border-rose-ink"}`}
                >
                  {option.id === "deluxe" && page.popularLabel.trim() && <span className="absolute -top-2.5 left-3 rounded-full bg-rose px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">{page.popularLabel}</span>}
                  <span className="block text-sm font-bold text-ink">{option.label}</span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-subtle">{option.detail}</span>
                  {(() => {
                    const p = sizePricing(product, option.id, data);
                    return (
                      <span className="mt-2 block text-sm font-semibold text-rose-ink">
                        {formatPrice(p.price)}
                        {p.saving > 0 && <span className="ml-1.5 text-[11px] font-normal text-subtle line-through">{formatPrice(p.original)}</span>}
                      </span>
                    );
                  })()}
                </button>
              );
            })}
          </div>
        </section>
        )}

        <section aria-labelledby="delivery-heading" className="mt-8" ref={deliveryRef}>
          <h2 id="delivery-heading" className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-ink">{step(2)}. When should it arrive?</h2>
          <DeliveryPicker allSameDay={product.sameDay} error={delivery.date && delivery.slot ? undefined : deliveryError} />
        </section>

        <section aria-labelledby="message-heading" className="mt-8">
          <div className="flex items-baseline justify-between">
            <h2 id="message-heading" className="text-xs font-bold uppercase tracking-[0.16em] text-ink">{step(3)}. Free message card</h2>
            <span className={`text-[11px] ${message.length > MESSAGE_LIMIT - 20 ? "text-rose-ink" : "text-subtle"}`}>
              {message.length}/{MESSAGE_LIMIT}
            </span>
          </div>
          <textarea
            value={message}
            maxLength={MESSAGE_LIMIT}
            onChange={(event) => setMessage(event.target.value)}
            rows={3}
            aria-labelledby="message-heading"
            placeholder={page.messagePlaceholder}
            className="mt-3 w-full resize-none rounded-md border border-line bg-surface p-4 text-sm text-ink outline-none transition focus:border-rose-ink"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {page.messageIdeas.filter((idea) => idea.trim()).map((idea) => (
              <button key={idea} type="button" onClick={() => setMessage(idea)} className="rounded-full bg-blush-soft px-3 py-1.5 text-[11px] text-muted hover:text-rose-ink">
                {idea.split(/[.!?]/)[0] || idea}
              </button>
            ))}
          </div>
        </section>

        {availableAddons.length > 0 && (
        <section aria-labelledby="addons-heading" className="mt-8">
          <h2 id="addons-heading" className="text-xs font-bold uppercase tracking-[0.16em] text-ink">{step(4)}. Make it extra special <span className="font-normal normal-case tracking-normal text-subtle">(optional)</span></h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {availableAddons.map((addon) => {
              const active = chosenAddons.includes(addon.id);
              return (
                <button
                  key={addon.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedAddons((current) => (active ? current.filter((id) => id !== addon.id) : [...current, addon.id]))}
                  className={`press relative flex items-center gap-3 rounded-md border p-3 text-left transition ${active ? "border-rose bg-blush-soft" : "border-line bg-surface hover:border-rose-ink"}`}
                >
                  <span className="text-2xl" aria-hidden="true">{addon.icon}</span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-ink">{addon.name}</span>
                    <span className="block text-[11px] text-subtle">+{formatPrice(addon.price)}</span>
                  </span>
                  {active && (
                    <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-rose text-white">
                      <svg viewBox="0 0 24 24" width="12" height="12" className="check-draw" aria-hidden="true">
                        <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
        )}

        <div className="sticky bottom-0 z-10 -mx-5 mt-8 border-t border-line bg-paper/95 px-5 py-4 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs text-subtle">Total</p>
              <p key={total} className="animate-tick display-font text-3xl font-bold text-ink">
                {formatPrice(total)}
              </p>
              {pricing.saving > 0 && <p className="text-[11px] font-bold text-sale">You save {formatPrice(pricing.saving)}</p>}
            </div>
            <p className="text-right text-[11px] leading-4 text-subtle">
              Delivery from {formatPrice(minFee)}
              {freeZone && data.delivery.freeThreshold > 0 && (
                <>
                  <br />
                  Free over {formatPrice(data.delivery.freeThreshold)} in {freeZone.label}
                </>
              )}
            </p>
          </div>
          <div className={`mt-4 grid gap-2 sm:grid-cols-[1fr_auto] sm:gap-3 ${whatsapp ? "grid-cols-[1fr_auto_auto]" : "grid-cols-[1fr_auto]"}`}>
            <button type="button" onClick={() => add(false)} disabled={soldOut} className="press bg-rose py-4 text-xs font-bold uppercase tracking-[0.14em] text-white shadow-[0_10px_26px_rgba(165,82,97,0.28)] hover:bg-rose-dark disabled:cursor-not-allowed disabled:bg-line-strong disabled:shadow-none">
              {soldOut ? "Sold out" : "Add to basket"}
            </button>
            <button type="button" onClick={() => add(true)} disabled={soldOut} className="press disabled:cursor-not-allowed disabled:opacity-40 border border-line-strong px-5 py-4 text-xs font-bold uppercase tracking-[0.14em] text-ink hover:border-rose-ink hover:text-rose-ink">
              Buy now
            </button>
            {whatsapp && (
              // Phones: a square logo button, so the bar that stays on screen keeps its height.
              <a
                href={whatsappLink(whatsapp, whatsappText)}
                target="_blank"
                rel="noopener noreferrer"
                className="press flex w-12 items-center justify-center gap-2.5 border border-line-strong text-xs font-bold text-ink hover:border-[#1a9e50] sm:col-span-2 sm:w-auto sm:py-3.5"
              >
                <WhatsAppIcon size={20} className="shrink-0 text-[#1a9e50]" />
                <span className="sr-only sm:not-sr-only">{soldOut ? "Ask on WhatsApp" : "Order on WhatsApp"}</span>
              </a>
            )}
          </div>
        </div>

        {page.trustBadges.some((badge) => badge.trim()) && (
          <ul className="mt-8 grid gap-3 rounded-lg bg-cream p-5 text-sm text-ink sm:grid-cols-3">
            {page.trustBadges.filter((badge) => badge.trim()).map((badge, index) => {
              const Icon = badgeIcons[index % badgeIcons.length];
              return (
                <li key={index} className="flex items-center gap-2.5">
                  <Icon size={18} className="shrink-0 text-rose-ink" /> {badge}
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-6 border-t border-line">
          <AccordionItem title="What's included" defaultOpen>
            <ul className="list-disc space-y-1 pl-5">
              {product.included.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </AccordionItem>
          {(isPlant ? page.plantCare : page.flowerCare).trim() && (
            <AccordionItem title={isPlant ? "Plant care" : "Flower care"}>
              <p className="whitespace-pre-line">{isPlant ? page.plantCare : page.flowerCare}</p>
            </AccordionItem>
          )}
          <AccordionItem title="Delivery & substitutions">
            <p>{deliveryText}</p>
          </AccordionItem>
        </div>
      </div>
    </div>
  );
}
