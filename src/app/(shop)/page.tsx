import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, CameraIcon, GiftIcon, LeafIcon, PinIcon, ShieldIcon, TruckIcon } from "@/components/icons";
import { Petals, Reveal } from "@/components/motion";
import ProductCard, { Rating } from "@/components/product-card";
import { formatPrice } from "@/lib/addons";
import { occasions, products } from "@/lib/catalog";
import { zones } from "@/lib/delivery";
import { reviews } from "@/lib/reviews";

const bestSellers = [...products].sort((a, b) => b.popularity - a.popularity).slice(0, 4);
const sameDayPicks = products.filter((p) => p.sameDay && !bestSellers.includes(p)).sort((a, b) => b.rating - a.rating).slice(0, 4);
const combos = products.filter((p) => p.type === "combos");

const promises = [
  { icon: TruckIcon, title: "Same-day delivery", text: "Order by 2 pm, anywhere in Dhaka city" },
  { icon: CameraIcon, title: "Photo before delivery", text: "See your flowers before they leave" },
  { icon: ShieldIcon, title: "7-day freshness promise", text: "Wilting early? We replace it, free" },
  { icon: GiftIcon, title: "Pay your way", text: "bKash, Nagad, card or cash on delivery" },
];

const steps = [
  { n: "01", title: "Choose and personalise", text: "Pick a bouquet, a size and extras like cake or chocolates. Write your message and we hand-write it on our card." },
  { n: "02", title: "We arrange it fresh", text: "A florist hand-ties your order that morning with stems from our studio cold room. We send you a photo before it leaves." },
  { n: "03", title: "Delivered with care", text: "Our own riders call ahead, carry flowers upright in cooled boxes and hand them over in your chosen slot." },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="hero-glow relative overflow-hidden">
        <Petals />
        <div className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-5 pb-20 pt-10 sm:pt-16 lg:grid-cols-[0.95fr_1.05fr] lg:px-8 lg:pb-28 lg:pt-20">
          <div className="relative z-10 max-w-[560px]">
            <p className="animate-rise mb-6 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-rose-ink">
              <span className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-rose" /> Dhaka&apos;s same-day florist
            </p>
            <h1 className="display-font text-[46px] font-bold leading-[0.98] tracking-[-0.045em] text-ink sm:text-[62px] lg:text-[78px]">
              <span className="animate-rise block" style={{ animationDelay: "80ms" }}>Flowers that</span>
              <span className="animate-rise block" style={{ animationDelay: "200ms" }}>
                <em className="font-normal text-rose-ink">say it</em> for you,
              </span>
              <span className="animate-rise block" style={{ animationDelay: "320ms" }}>today.</span>
            </h1>
            <p className="animate-rise mt-7 max-w-[430px] text-[16px] leading-7 text-muted" style={{ animationDelay: "440ms" }}>
              Hand-tied bouquets, flower &amp; cake combos and plants, arranged fresh every morning and delivered across Dhaka by our own riders.
            </p>
            <div className="animate-rise mt-9 flex flex-wrap items-center gap-4" style={{ animationDelay: "560ms" }}>
              <Link href="/shop" className="press group flex items-center gap-2 bg-rose px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-white shadow-[0_12px_30px_rgba(165,82,97,0.28)] hover:bg-rose-dark">
                Shop flowers <ArrowRightIcon size={16} className="transition-transform group-hover:translate-x-1" />
              </Link>
              <Link href="/shop?sameDay=1" className="link-grow pb-1 text-xs font-bold uppercase tracking-[0.14em] text-rose-ink">
                Send today
              </Link>
            </div>
            <div className="animate-rise mt-10 flex items-center gap-4" style={{ animationDelay: "680ms" }}>
              <Rating value={4.9} size={14} />
              <span className="text-xs text-subtle">4.9 from 2,400+ reviews · 38,000 deliveries in Dhaka</span>
            </div>
          </div>
          <div className="animate-fade relative mx-auto w-full max-w-[580px]" style={{ animationDuration: "1200ms" }}>
            <div className="absolute -right-6 -top-8 h-40 w-40 rounded-full bg-[#e6c6c1]/60 blur-3xl" />
            <div className="relative aspect-[0.9] overflow-hidden rounded-b-[12px] rounded-t-[48%] bg-cream shadow-[0_30px_80px_rgba(70,40,35,0.22)]">
              <Image src="/images/hero-garden-bouquet.jpg" alt="Golden poppies in full bloom under a blue sky" fill priority sizes="(min-width: 1024px) 580px, 92vw" className="animate-ken-burns object-cover" />
            </div>
            <Link href="/product/crimson-promise" className="animate-rise group absolute -bottom-6 left-3 flex items-center gap-4 bg-surface p-3 pr-6 shadow-xl sm:-left-8" style={{ animationDelay: "900ms" }}>
              <Image src="/products/crimson-promise.jpg" alt="" width={56} height={64} className="h-16 w-14 rounded object-cover" />
              <span>
                <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-rose-ink">Today&apos;s best seller</span>
                <span className="display-font block text-lg font-semibold text-ink">Crimson Promise</span>
                <span className="text-xs text-subtle">from {formatPrice(2450)} <ArrowRightIcon size={12} className="inline transition-transform group-hover:translate-x-1" /></span>
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Promises */}
      <section aria-label="Our promises" className="border-y border-line bg-paper">
        <ul className="mx-auto grid max-w-[1240px] grid-cols-2 gap-y-6 px-5 py-8 lg:grid-cols-4 lg:px-8">
          {promises.map(({ icon: Icon, title, text }, index) => (
            <Reveal as="li" key={title} delay={index * 90} className="flex items-start gap-3 pr-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush text-rose-ink">
                <Icon size={20} />
              </span>
              <span>
                <span className="block text-sm font-bold text-ink">{title}</span>
                <span className="mt-0.5 block text-xs leading-5 text-subtle">{text}</span>
              </span>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* Occasions */}
      <section className="mx-auto max-w-[1240px] px-5 py-20 lg:px-8">
        <Reveal className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">Shop by occasion</p>
            <h2 className="display-font mt-2 text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">What are we celebrating?</h2>
          </div>
          <Link href="/shop" className="link-grow hidden text-xs font-bold uppercase tracking-widest text-rose-ink sm:block">All flowers →</Link>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {occasions.slice(0, 8).map((occasion, index) => (
            <Reveal key={occasion.slug} delay={(index % 4) * 80}>
              <Link href={`/occasions/${occasion.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-md">
                <Image src={occasion.image} alt="" fill sizes="(min-width: 768px) 290px, 50vw" className="object-cover transition duration-[1000ms] ease-out group-hover:scale-[1.07]" />
                <div className="image-overlay absolute inset-0 transition-opacity duration-500 group-hover:opacity-90" />
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                  <p className="display-font text-xl font-semibold text-white sm:text-2xl">{occasion.label}</p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-widest text-white/80">
                    Shop now <ArrowRightIcon size={12} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Best sellers */}
      <section className="bg-cream py-20">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <Reveal className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">Best sellers</p>
              <h2 className="display-font mt-2 text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">Dhaka&apos;s favourites</h2>
            </div>
            <Link href="/shop?sort=popular" className="link-grow hidden text-xs font-bold uppercase tracking-widest text-rose-ink sm:block">Shop all →</Link>
          </Reveal>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {bestSellers.map((product, index) => (
              <Reveal key={product.slug} delay={index * 80}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Combos banner */}
      <section className="mx-auto max-w-[1240px] px-5 py-20 lg:px-8">
        <div className="grid overflow-hidden rounded-lg bg-bark lg:grid-cols-2">
          <Reveal className="relative min-h-[320px] lg:min-h-[480px]">
            <Image src="/products/birthday-roses-cake.jpg" alt="Red roses with a birthday cake" fill sizes="(min-width: 1024px) 620px, 100vw" className="object-cover" />
          </Reveal>
          <Reveal delay={150} className="flex flex-col justify-center p-8 text-[#f9eee8] sm:p-12 lg:p-16">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#e7aab0]">Flowers &amp; cake</p>
            <h2 className="display-font mt-3 text-4xl font-bold leading-tight sm:text-5xl">
              Make it a <em className="font-normal text-[#e7aab0]">celebration.</em>
            </h2>
            <p className="mt-5 max-w-[420px] text-sm leading-7 text-[#cfbdb5]">
              Pair any bouquet with a cake baked that morning by our partner bakery, your message piped on top. Add candles, balloons or a teddy in one click.
            </p>
            <ul className="mt-7 space-y-3">
              {combos.map((combo) => (
                <li key={combo.slug}>
                  <Link href={`/product/${combo.slug}`} className="group flex items-center justify-between gap-4 border-b border-white/15 pb-3 text-sm">
                    <span className="display-font text-lg">{combo.name}</span>
                    <span className="flex items-center gap-2 text-[#e7aab0]">
                      from {formatPrice(combo.sizes[0].price)} <ArrowRightIcon size={14} className="transition-transform group-hover:translate-x-1" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Same-day picks */}
      <section className="mx-auto max-w-[1240px] px-5 pb-20 lg:px-8">
        <Reveal className="flex items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-sage-ink">
              <TruckIcon size={14} /> Arrives today
            </p>
            <h2 className="display-font mt-2 text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">Same-day picks</h2>
          </div>
          <Link href="/shop?sameDay=1" className="link-grow hidden text-xs font-bold uppercase tracking-widest text-rose-ink sm:block">See all same-day →</Link>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {sameDayPicks.map((product, index) => (
            <Reveal key={product.slug} delay={index * 80}>
              <ProductCard product={product} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-t border-line bg-paper py-20">
        <div className="mx-auto grid max-w-[1240px] gap-12 px-5 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
          <Reveal>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">How it works</p>
            <h2 className="display-font mt-3 max-w-[400px] text-4xl font-bold leading-[1.05] tracking-[-0.04em] text-ink sm:text-5xl">
              Good flowers.
              <br />
              <em className="font-normal text-rose-ink">No guesswork.</em>
            </h2>
            <p className="mt-5 max-w-[360px] text-sm leading-7 text-muted">Every Lumiere order is made by a florist, checked by a second pair of eyes and photographed before it leaves the studio.</p>
          </Reveal>
          <div className="grid gap-8 sm:grid-cols-3">
            {steps.map((step, index) => (
              <Reveal key={step.n} delay={index * 120} className="border-t border-line pt-6">
                <span className="display-font text-4xl text-rose-ink">{step.n}</span>
                <h3 className="mt-4 font-bold text-ink">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted">{step.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="overflow-hidden bg-blush-soft py-20">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">Kind words</p>
              <h2 className="display-font mt-2 text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">Rated 4.9 by Dhaka</h2>
            </div>
            <Rating value={4.9} count={2417} size={16} />
          </Reveal>
        </div>
        <div className="hide-scrollbar mt-10 motion-reduce:overflow-x-auto motion-reduce:px-5">
        <div className="flex w-max gap-5 hover:[animation-play-state:paused] motion-safe:animate-marquee">
          {[...reviews, ...reviews].map((review, index) => (
            <figure key={`${review.id}-${index}`} aria-hidden={index >= reviews.length} className="w-[320px] shrink-0 rounded-lg bg-surface p-6 shadow-[0_6px_20px_rgba(70,50,40,0.06)]">
              <Rating value={review.rating} />
              <blockquote className="mt-4">
                <p className="display-font text-lg font-semibold text-ink">“{review.title}”</p>
                <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{review.body}</p>
              </blockquote>
              <figcaption className="mt-4 text-xs text-subtle">
                <span className="font-semibold text-ink">{review.name}</span> · {review.area}
              </figcaption>
            </figure>
          ))}
        </div>
        </div>
      </section>

      {/* Delivery areas */}
      <section className="mx-auto max-w-[1240px] px-5 py-20 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">Where we deliver</p>
            <h2 className="display-font mt-2 text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">All across Dhaka, by our own riders</h2>
            <p className="mt-4 max-w-[420px] text-sm leading-7 text-muted">Five delivery slots a day, including a midnight surprise slot. Sending from abroad? Pay by card and we&apos;ll keep you posted on WhatsApp.</p>
            <Link href="/delivery" className="link-grow mt-6 inline-block text-xs font-bold uppercase tracking-widest text-rose-ink">Delivery information →</Link>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            {zones.map((zone, index) => (
              <Reveal key={zone.id} delay={index * 120} className="rounded-lg border border-line bg-surface p-6">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-2 font-bold text-ink">
                    <PinIcon size={18} className="text-rose-ink" /> {zone.label}
                  </p>
                  <span className="rounded-full bg-blush px-3 py-1 text-xs font-bold text-rose-ink">{formatPrice(zone.fee)}</span>
                </div>
                <p className="mt-4 text-sm leading-6 text-muted">{zone.areas.join(" · ")}</p>
                {zone.id === "central" && <p className="mt-3 text-xs font-semibold text-sage-ink">Free over ৳5,000 · same-day available</p>}
                {zone.id === "outer" && <p className="mt-3 text-xs text-subtle">Next-day or afternoon slots · prepaid orders only</p>}
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Reminder CTA */}
      <section className="bg-sage">
        <Reveal className="mx-auto flex max-w-[1240px] flex-col items-start justify-between gap-6 px-5 py-14 md:flex-row md:items-center lg:px-8">
          <div className="flex items-start gap-4">
            <LeafIcon size={32} className="shrink-0 text-sage-ink" />
            <div>
              <h2 className="display-font text-2xl font-bold text-sage-ink sm:text-3xl">Never miss a birthday again</h2>
              <p className="mt-1 text-sm text-sage-muted">Save important dates and we&apos;ll remind you a few days before.</p>
            </div>
          </div>
          <Link href="/account#reminders" className="press shrink-0 border border-sage-ink px-6 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-sage-ink hover:bg-sage-ink hover:text-sage">
            Set a reminder
          </Link>
        </Reveal>
      </section>
    </>
  );
}
