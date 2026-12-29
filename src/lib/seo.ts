// Page titles, descriptions, canonical links and structured data (JSON-LD), all written from the
// live shop data, so search results never promise something the admin has switched off.

import type { Metadata } from "next";
import { formatPrice } from "@/lib/addons";
import type { OccasionSlug } from "@/lib/catalog";
import { phoneLink } from "@/lib/contact-links";
import { formatClock, normalizeBdPhone } from "@/lib/delivery";
import { landingForOccasion, midnightSlot, openLandings } from "@/lib/landing";
import type { Pricing } from "@/lib/offers";
import { stockedTypes, visibleProducts, walletLabel, walletMethods, type AdminProduct, type ShopData } from "@/lib/shop-model";
import { siteUrl } from "@/lib/site-url";

export const SITE_NAME = "Phool Ghor";
export const SITE_NAME_BN = "ফুল ঘর";

/**
 * What people type to find a flower shop here, for the keywords tag. Google ignores that tag and a few
 * smaller search engines read it; what counts is that the same words are in the titles and page text.
 */
const shopKeywords = [
  "flowers in dhaka", "flower shop in dhaka", "online flower shop in dhaka", "bouquet shop in dhaka", "online flower shop in bangladesh", "best flower shop in dhaka", "flower shop in dhaka city", "flower shop near me", "florist dhaka",
  "flower delivery dhaka", "online flower delivery dhaka", "same day flower delivery dhaka", "flower home delivery in dhaka", "flower bouquet delivery in dhaka",
  "flower delivery bangladesh", "send flowers to dhaka", "order flowers dhaka",
  "phool", "phool ghor", "phool store dhaka", "phool shop in dhaka", "phool store near me", "fuler dokan", "fuler dokan dhaka", "fuler dokan near me", "fuler tora", "ful delivery dhaka",
  "ফুল ঘর", "ফুলের দোকান", "ফুলের দোকান ঢাকা", "অনলাইন ফুলের দোকান", "অনলাইন ফুল ডেলিভারি", "ফুল ডেলিভারি ঢাকা", "ফুলের তোড়া", "ফুলের তোড়া দাম", "ফুলের বুকেট", "ফুলের বুকে",
];

/** The shop's own pages elsewhere: tells Google they are all the same business. */
const profiles = ["https://www.facebook.com/profile.php?id=61597215223636", "https://www.instagram.com/phoolghor/"];

const shareImage = { url: "/images/share-cover.jpg", width: 1200, height: 630, alt: "Phool Ghor: same-day flower delivery in Dhaka" };

export const absoluteUrl = (path: string) => (path === "/" ? siteUrl : `${siteUrl}${path}`);

/** Uploaded photos are data URLs; only real image paths can be linked to. */
export const linkableImages = (images: string[]) => images.filter((src) => src.startsWith("/"));

/** Google shows about 155 characters. Cuts at a word and tidies the end. */
export function clip(text: string, max = 155) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.&–-]+$/, "")}…`;
}

type PageMeta = {
  title: string;
  description: string;
  /** The page's one true address, without filters. */
  path: string;
  /** Site-relative photo for link previews; the shop's cover picture if left out. */
  image?: { src: string; alt: string };
  /** False keeps the page out of search results. */
  index?: boolean;
  /** Searches this page answers, put before the shop's general ones. */
  keywords?: string[];
  /** The same page in the other language. */
  languages?: { en: string; bn: string };
  locale?: "en_BD" | "bn_BD";
};

export function pageMeta({ title, description, path, image, index = true, keywords = [], languages, locale = "en_BD" }: PageMeta): Metadata {
  const full = `${title} | ${SITE_NAME}`;
  const text = clip(description);
  // Photos go through the image optimiser: originals can be 1 MB, and WhatsApp skips large previews.
  const images = image?.src.startsWith("/") ? [{ url: `/_next/image?url=${encodeURIComponent(image.src)}&w=1200&q=75`, alt: image.alt }] : [shareImage];
  return {
    title: { absolute: full },
    description: text,
    keywords: [...new Set([...keywords, ...shopKeywords])],
    alternates: {
      canonical: absoluteUrl(path),
      ...(languages ? { languages: { en: absoluteUrl(languages.en), bn: absoluteUrl(languages.bn), "x-default": absoluteUrl(languages.en) } } : {}),
    },
    openGraph: { type: "website", siteName: SITE_NAME, locale, url: absoluteUrl(path), title: full, description: text, images },
    twitter: { card: "summary_large_image", title: full, description: text, images },
    // Large photo previews: flowers are chosen by the picture.
    robots: index ? { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } : { index: false, follow: true },
  };
}

// ---------- Words built from the shop data ----------

const joinWords = (words: string[], last = "and") => (words.length > 1 ? `${words.slice(0, -1).join(", ")} ${last} ${words[words.length - 1]}` : (words[0] ?? ""));

/** "roses, lilies and gerberas": only what is in the shop now. */
export function flowerWords(data: ShopData) {
  const flowers = openLandings(data).flatMap((landing) => landing.flowers ?? []);
  if (flowers.length > 1) return joinWords(flowers);
  const types = stockedTypes(data).map((type) => type.label.toLowerCase());
  return joinWords([...types.filter((type) => type !== "mixed bouquets"), ...types.filter((type) => type === "mixed bouquets")]) || "fresh flowers";
}

/** "bKash or cash on delivery" */
export const paymentWords = (data: ShopData) =>
  joinWords([...walletMethods.filter((method) => data.payments[method]).map((method) => walletLabel[method]), ...(data.payments.card ? ["card"] : []), ...(data.payments.cod ? ["cash on delivery"] : [])], "or");

/** "Dhaka city ৳150, Greater Dhaka ৳300" */
export const feeWords = (data: ShopData) => data.delivery.zones.map((zone) => `${zone.label} ${formatPrice(zone.fee)}`).join(", ");

/** "11:30 pm – 12:30 am", or "" while the midnight slot is off. */
export const midnightWords = (data: ShopData) => midnightSlot(data)?.label.split("·").pop()!.trim() ?? "";

export const cutoffWords = (data: ShopData) => formatClock(data.delivery.cutoffMinutes);

/** Search wording per occasion, as in "Birthday Flower Delivery". The admin's own label ("For Ammu") stays the page heading. */
export const occasionSearchName: Record<OccasionSlug, string> = {
  birthday: "Birthday Flower",
  anniversary: "Anniversary Flower",
  love: "Romantic Flower",
  congratulations: "Congratulations Flower",
  "get-well": "Get Well Soon Flower",
  sympathy: "Sympathy Flower",
  "thank-you": "Thank You Flower",
  "mothers-day": "Mother's Day Flower",
  "just-because": "Just Because Flower",
};

/** Products on an occasion page. */
export const occasionProducts = (slug: OccasionSlug, data: ShopData) => visibleProducts(data).filter((product) => product.occasions.includes(slug));

/** The page search engines should show for an occasion: its search page if there is one, so the two don't compete. */
export function occasionCanonical(slug: OccasionSlug, data: ShopData) {
  const landing = landingForOccasion(slug, data);
  return landing ? `/flowers/${landing.slug}` : `/occasions/${slug}`;
}

/** Only occasions that are switched on and have something to sell belong in search results. */
export const occasionIndexable = (slug: OccasionSlug, data: ShopData) => data.occasions[slug] && occasionProducts(slug, data).length > 0;

export function productDescription(product: AdminProduct, pricing: Pricing, from: boolean) {
  const facts = `${from ? "From " : ""}${formatPrice(pricing.price)}. ${product.sameDay ? "Same-day" : "Next-day"} delivery in Dhaka.`;
  const room = 154 - facts.length;
  const text = product.description.split(/\n/)[0].replace(/\s+/g, " ").trim();
  // Whole sentences if they say enough: better than ending on "Ready to…".
  const whole = (text.slice(0, room).match(/^.*[.!?](?=\s|$)/)?.[0] ?? "").trim();
  return `${text.length > room && whole.length >= 60 ? whole : clip(text, room)} ${facts}`;
}

// ---------- Structured data ----------

const shopId = `${siteUrl}/#shop`;

/** "9 am – 10 pm, every day" → opening hours; other wordings are left out rather than guessed. */
function openingHours(hours: string) {
  const match = /^\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*[–—-]\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*,?\s*(every ?day|daily)\s*$/i.exec(hours);
  if (!match) return undefined;
  const clock = (hour: string, minutes: string | undefined, half: string) => `${String((Number(hour) % 12) + (half.toLowerCase() === "pm" ? 12 : 0)).padStart(2, "0")}:${minutes ?? "00"}`;
  return {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    opens: clock(match[1], match[2], match[3]),
    closes: clock(match[4], match[5], match[6]),
  };
}

/**
 * The business and the website, for the home page. The star rating shown on the page is left out on
 * purpose: Google only allows ratings collected from real customers, and penalises anything else.
 */
export function shopLd(data: ShopData, lowest: number, highest: number) {
  const { contact } = data.content;
  const hours = openingHours(contact.hours);
  return [
    {
      "@type": "Florist",
      "@id": shopId,
      name: SITE_NAME,
      alternateName: [SITE_NAME_BN, "Phool Ghor flower shop"],
      url: siteUrl,
      logo: absoluteUrl("/brand/phool-ghor-logo.png"),
      image: absoluteUrl(shareImage.url),
      description: `Online flower shop in Dhaka, Bangladesh, delivering hand-tied bouquets the same day for orders placed by ${cutoffWords(data)}.`,
      ...(normalizeBdPhone(contact.phone) ? { telephone: phoneLink(contact.phone).slice(4) } : {}),
      ...(contact.address.trim()
        ? { address: { "@type": "PostalAddress", streetAddress: contact.address.trim(), addressLocality: "Dhaka", addressCountry: "BD" } }
        : {}),
      areaServed: data.delivery.zones.flatMap((zone) => zone.areas).map((name) => ({ "@type": "Place", name })),
      ...(hours ? { openingHoursSpecification: hours } : {}),
      ...(lowest > 0 ? { priceRange: lowest === highest ? formatPrice(lowest) : `${formatPrice(lowest)} – ${formatPrice(highest)}` } : {}),
      currenciesAccepted: "BDT",
      paymentAccepted: paymentWords(data),
      sameAs: profiles,
    },
    { "@type": "WebSite", "@id": `${siteUrl}/#website`, name: SITE_NAME, alternateName: SITE_NAME_BN, url: siteUrl, inLanguage: ["en", "bn"], publisher: { "@id": shopId } },
  ];
}

/** Home → … → this page. */
export const breadcrumbLd = (trail: { name: string; path: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Home", path: "/" }, ...trail].map(({ name, path }, index) => ({ "@type": "ListItem", position: index + 1, name, item: absoluteUrl(path) })),
});

export const productListLd = (name: string, products: AdminProduct[]) => ({
  "@type": "ItemList",
  name,
  numberOfItems: products.length,
  itemListElement: products.map((product, index) => ({ "@type": "ListItem", position: index + 1, url: absoluteUrl(`/product/${product.slug}`), name: product.name })),
});

export function productLd(product: AdminProduct, prices: Pricing[], data: ShopData) {
  const amounts = prices.map((pricing) => pricing.price);
  const low = Math.min(...amounts);
  const high = Math.max(...amounts);
  const url = absoluteUrl(`/product/${product.slug}`);
  const zone = data.delivery.zones[0];
  const days = (min: number, max: number) => ({ "@type": "QuantitativeValue", minValue: min, maxValue: max, unitCode: "DAY" });
  const offer = {
    url,
    priceCurrency: "BDT",
    availability: product.soldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
    itemCondition: "https://schema.org/NewCondition",
    seller: { "@type": "Florist", "@id": shopId, name: SITE_NAME },
    ...(zone
      ? {
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: { "@type": "MonetaryAmount", value: zone.freeOver && data.delivery.freeThreshold > 0 && low >= data.delivery.freeThreshold ? 0 : zone.fee, currency: "BDT" },
            shippingDestination: { "@type": "DefinedRegion", addressCountry: "BD", addressRegion: "Dhaka" },
            deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: product.sameDay ? days(0, 1) : days(1, 1), transitTime: days(0, 0) },
          },
        }
      : {}),
  };
  return {
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.name,
    description: product.description.replace(/\s+/g, " ").trim(),
    sku: product.slug,
    url,
    image: linkableImages(product.images).map(absoluteUrl),
    brand: { "@type": "Brand", name: SITE_NAME },
    // Google rejects an AggregateRating with no reviews, and a new product has none yet.
    ...(product.reviewCount > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount } } : {}),
    offers: low === high ? { "@type": "Offer", price: low, ...offer } : { "@type": "AggregateOffer", lowPrice: low, highPrice: high, offerCount: prices.length, ...offer },
  };
}

export const faqLd = (data: ShopData) => ({
  "@type": "FAQPage",
  mainEntity: data.site.faq.groups.flatMap((group) => group.items.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }))),
});
