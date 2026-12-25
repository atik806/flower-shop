// The shop's data model: types, defaults, normalising saved data and derived helpers.
// Plain module (no "use client") so server routes can price orders with the same code as the browser.

import { defaultTheme, normalizeTheme, type ThemeSettings } from "@/lib/theme";
import { addons as seedAddons, type Addon } from "@/lib/addons";
import { colours, matchesQuery, occasions, products as seedProducts, productTypes, type OccasionSlug, type Product, type ProductType } from "@/lib/catalog";
import { defaultDelivery, normalizeBdPhone, type DeliveryConfig } from "@/lib/delivery";
import { defaultOffers, fromPricing, priceSize, type Offer } from "@/lib/offers";
import type { Review } from "@/lib/reviews";
import { defaultSiteContent, mergeContent, type SiteContent } from "@/lib/site-content";

export type SectionKey = "plants";
export type PaymentMethod = "bkash" | "nagad" | "card" | "cod";

/** Mobile wallets a customer can pay by sending money to the shop's own number. */
export type WalletMethod = "bkash" | "nagad";
export type WalletKind = "personal" | "agent" | "merchant";
export type WalletAccount = { number: string; kind: WalletKind };
export const walletMethods: WalletMethod[] = ["bkash", "nagad"];
export const walletLabel: Record<WalletMethod, string> = { bkash: "bKash", nagad: "Nagad" };
/** What the customer picks in their wallet app for each kind of receiving number. */
export const walletAction: Record<WalletKind, string> = { personal: "Send Money", agent: "Cash Out", merchant: "Payment" };
export const walletKindLabel: Record<WalletKind, string> = { personal: "Personal", agent: "Agent", merchant: "Merchant" };
export const isWallet = (method: string): method is WalletMethod => method === "bkash" || method === "nagad";
/** The shop's number for this wallet, if one is set up (null: the wallet can't be paid by hand). */
export function walletAccount(method: string, data: Pick<ShopData, "paymentAccounts">): WalletAccount | null {
  if (!isWallet(method)) return null;
  const account = data.paymentAccounts[method];
  const number = normalizeBdPhone(account?.number ?? "");
  return number ? { number, kind: account.kind } : null;
}
/** 01886500542 → "01886-500542" */
export const formatWalletNumber = (number: string) => (/^01\d{9}$/.test(number) ? `${number.slice(0, 5)}-${number.slice(5)}` : number);

export type AdminProduct = Product & { hidden?: boolean; soldOut?: boolean; custom?: boolean };
export type ShopAddon = Addon & { enabled: boolean; section?: SectionKey };
export type ShopReview = Review & { hidden?: boolean };

export type ShopContent = {
  announcement: string;
  hero: { eyebrow: string; title: string; text: string; image: string; primaryButton: string; secondaryButton: string };
  contact: { phone: string; whatsapp: string; email: string; address: string; hours: string };
};

/** The "shop is closed" switch and what visitors read while it's on (admin: Open / close shop). */
export type ShopClosure = {
  on: boolean;
  title: string;
  message: string;
  /** When the shop opens again, in the admin's own words. Empty hides the line. It doesn't open the shop by itself. */
  reopens: string;
};

export type ShopData = {
  /** While on, visitors only see the closed page and no orders are taken. The team can still look around. */
  closure: ShopClosure;
  sections: Record<SectionKey, boolean>;
  /**
   * Off: every product is sold at one price (its first size) and the size picker is hidden.
   * The other sizes stay saved, so turning it back on brings them back (admin: Sections & payments).
   */
  sizeChoice: boolean;
  occasions: Record<OccasionSlug, boolean>;
  payments: Record<PaymentMethod, boolean>;
  /** The shop's bKash / Nagad numbers that customers send money to (admin: Sections & payments). */
  paymentAccounts: Record<WalletMethod, WalletAccount>;
  products: AdminProduct[];
  addons: ShopAddon[];
  delivery: DeliveryConfig;
  content: ShopContent;
  /** Page words, photos and lists: home, product page, info pages, footer, occasions. */
  site: SiteContent;
  reviews: ShopReview[];
  offers: Offer[];
  /** Colour theme and seasonal look (admin: Theme & season). */
  theme: ThemeSettings;
};

export const sectionInfo: Record<SectionKey, { label: string; types: ProductType[]; description: string }> = {
  plants: { label: "Plants", types: ["plants"], description: "Indoor plants, the Plants menu link and the plants filter." },
};

// Phool Ghor is flowers only: cake combos and the cake add-on were removed. Browsers that saved
// shop data before then still hold them, so they are dropped when the data is read.
const removedProducts = new Set(["birthday-roses-cake", "anniversary-cake-roses", "ammu-chocolate-combo"]);
const removedAddons = new Set(["chocolate-cake-half"]);
const removedImages = /\/products\/(birthday-roses-cake|anniversary-cake-roses|chocolate-cake)\.jpg$/;
const isRemovedProduct = (product: { slug: string; type: string }) => removedProducts.has(product.slug) || product.type === "combos";

// Old default wording that mentioned cakes, swapped for the new defaults when found in saved data.
const replacedText: Record<string, string> = {
  "Hand-tied flowers, cakes and plants, delivered across Dhaka by our own riders since 2019.": "Hand-tied flowers and plants, delivered across Dhaka by our own riders since 2019.",
  "Pick a bouquet, a size and extras like cake or chocolates. Write your message and we hand-write it on our card.": "Pick a bouquet, a size and extras like a vase or chocolates. Write your message and we hand-write it on our card.",
  "Bright bouquets and flower-and-cake combos to make their day. Add a cake, balloons or a teddy at checkout.": "Bright, happy bouquets to make their day. Add balloons or a teddy at checkout.",
  "Celebrate the years together with roses, lilies and something sweet. Midnight delivery available.": "Celebrate the years together with roses, lilies and orchids. Midnight delivery available.",
};

/** Drop saved paths to the removed cake photos (so the default photo shows) and update old cake wording. */
function dropRemovedImages(value: unknown): unknown {
  if (typeof value === "string") return removedImages.test(value) ? undefined : (replacedText[value] ?? value);
  if (Array.isArray(value)) return value.map(dropRemovedImages).filter((item) => item !== undefined);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, dropRemovedImages(item)]).filter(([, item]) => item !== undefined));
  return value;
}

export const defaultShopData: ShopData = {
  closure: {
    on: false,
    title: "We're closed for now",
    message: "Our florists are taking a short break. Please check back soon.",
    reopens: "",
  },
  sections: { plants: true },
  sizeChoice: false,
  occasions: Object.fromEntries(occasions.map((o) => [o.slug, true])) as Record<OccasionSlug, boolean>,
  payments: { bkash: true, nagad: false, card: false, cod: true },
  paymentAccounts: { bkash: { number: "01886500542", kind: "personal" }, nagad: { number: "", kind: "personal" } },
  // The starter products' ratings are samples, so they are never shown or sent to search engines.
  products: seedProducts.map((product) => ({ ...product, reviewCount: 0 })),
  addons: seedAddons.map((addon) => ({ ...addon, enabled: true })),
  delivery: defaultDelivery,
  content: {
    announcement: "Free delivery in Dhaka city on orders over ৳5,000",
    hero: {
      eyebrow: "Same-day delivery in Dhaka",
      title: "Fresh flowers, delivered today.",
      text: "Order by 2 pm and our florists hand-deliver it the same day.",
      image: "/images/hero-bouquet.jpg",
      primaryButton: "Shop flowers",
      secondaryButton: "Send today",
    },
    contact: {
      // Empty until the admin fills them in (Store content): empty ones are left off the shop.
      phone: "",
      whatsapp: "",
      email: "",
      address: "",
      hours: "9 am – 10 pm, every day",
    },
  },
  site: defaultSiteContent,
  reviews: [],
  offers: defaultOffers,
  theme: defaultTheme,
};

// Saved data may be older than the current shape: fill gaps from the defaults.
const normalized = new WeakMap<object, ShopData>();
export function normalize(raw: Partial<ShopData>): ShopData {
  const hit = normalized.get(raw);
  if (hit) return hit;
  const d = defaultShopData;
  const value: ShopData = {
    closure: { ...d.closure, ...raw.closure },
    sections: { plants: raw.sections?.plants ?? d.sections.plants },
    sizeChoice: raw.sizeChoice ?? d.sizeChoice,
    occasions: { ...d.occasions, ...raw.occasions },
    payments: { ...d.payments, ...raw.payments },
    paymentAccounts: {
      bkash: { ...d.paymentAccounts.bkash, ...raw.paymentAccounts?.bkash },
      nagad: { ...d.paymentAccounts.nagad, ...raw.paymentAccounts?.nagad },
    },
    products: (raw.products ?? d.products).filter((product) => !isRemovedProduct(product)),
    // `section` was "cakesGifts" for gift extras; that switch is gone, so they follow their own toggle.
    addons: (raw.addons ?? d.addons).filter((addon) => !removedAddons.has(addon.id)).map(({ section, ...addon }) => (section === "plants" ? { ...addon, section } : addon)),
    delivery: { ...d.delivery, ...raw.delivery },
    content: {
      ...d.content,
      ...raw.content,
      hero: { ...d.content.hero, ...(dropRemovedImages(raw.content?.hero) as Partial<ShopContent["hero"]> | undefined) },
      contact: { ...d.content.contact, ...raw.content?.contact },
    },
    site: mergeContent(d.site, dropRemovedImages(raw.site)),
    reviews: (raw.reviews ?? d.reviews).filter((review) => !removedProducts.has(review.product)),
    offers: raw.offers ?? d.offers,
    theme: normalizeTheme(raw.theme),
  };
  normalized.set(raw, value);
  return value;
}

// ---------- Derived helpers ----------

export const sectionForType = (type: ProductType): SectionKey | undefined =>
  (Object.keys(sectionInfo) as SectionKey[]).find((key) => sectionInfo[key].types.includes(type));

export const isTypeEnabled = (type: ProductType, data: ShopData) => {
  const section = sectionForType(type);
  return section ? data.sections[section] : true;
};

/** Can this product be shown in the shop right now? (Sold-out products are shown, but can't be bought.) */
export const isListed = (product: AdminProduct, data: ShopData) => !product.hidden && isTypeEnabled(product.type, data);

export const visibleProducts = (data: ShopData) => data.products.filter((product) => isListed(product, data));

export const findProduct = (slug: string, data: ShopData) => data.products.find((product) => product.slug === slug);

export const enabledTypes = (data: ShopData) => productTypes.filter((type) => isTypeEnabled(type.slug, data));

/** Flower types the customer can actually find something in (switched on and with a listed product). */
export const stockedTypes = (data: ShopData) => {
  const listed = visibleProducts(data);
  return enabledTypes(data).filter((type) => listed.some((product) => product.type === type.slug));
};

export const hasStockedType = (type: ProductType, data: ShopData) => stockedTypes(data).some((item) => item.slug === type);

/** Colours that at least one listed product comes in. */
export const stockedColours = (data: ShopData) => {
  const listed = visibleProducts(data);
  return colours.filter((colour) => listed.some((product) => product.colours.includes(colour.slug)));
};

/** An occasion with the admin's label, intro and photo. */
export const occasionFor = (slug: OccasionSlug, data: ShopData) => {
  const base = occasions.find((occasion) => occasion.slug === slug)!;
  return { ...base, ...data.site.occasions[slug] };
};

export const allOccasions = (data: ShopData) => occasions.map((occasion) => occasionFor(occasion.slug, data));

export const enabledOccasions = (data: ShopData) => allOccasions(data).filter((occasion) => data.occasions[occasion.slug]);

/** The sizes a customer can buy: all of them, or only the first when size choices are off. */
export const saleSizes = (product: Pick<Product, "sizes">, data: Pick<ShopData, "sizeChoice">) => (data.sizeChoice ? product.sizes : product.sizes.slice(0, 1));

/** The product with only its buyable sizes, for pricing helpers that look at every size. */
export const forSale = <T extends Pick<Product, "sizes">>(product: T, data: Pick<ShopData, "sizeChoice">): T => (data.sizeChoice ? product : { ...product, sizes: product.sizes.slice(0, 1) });

/** The size a line is sold at: the one picked if it can be bought, otherwise the first. */
export const sizeFor = (product: Pick<Product, "sizes">, sizeId: string, data: Pick<ShopData, "sizeChoice">) => {
  const sizes = saleSizes(product, data);
  return sizes.find((item) => item.id === sizeId) ?? sizes[0];
};

/** Price of one size after the best live offer. */
export const sizePricing = (product: AdminProduct, sizeId: string, data: ShopData) => priceSize(product, sizeFor(product, sizeId, data), data.offers);

/** Lowest price after offers, for "from ৳…". */
export const fromPricingOf = (product: AdminProduct, data: ShopData) => fromPricing(forSale(product, data), data.offers);

export const visibleReviews = (data: ShopData) => data.reviews.filter((review) => !review.hidden);

/** Reviews for a product, topped up with other reviews so the section is never thin. */
export function reviewsForProduct(slug: string, data: ShopData) {
  const all = visibleReviews(data);
  const own = all.filter((review) => review.product === slug);
  return { own, shown: own.length >= 3 ? own : [...own, ...all.filter((review) => review.product !== slug)].slice(0, 4) };
}

export const enabledAddons = (data: ShopData) => data.addons.filter((addon) => addon.enabled && (!addon.section || data.sections[addon.section]));

export const findAddon = (id: string, data: ShopData) => data.addons.find((addon) => addon.id === id);

export const searchProducts = (query: string, data: ShopData) => visibleProducts(data).filter((product) => matchesQuery(product, query));

export function relatedFrom(product: Product, data: ShopData, count = 4) {
  return visibleProducts(data)
    .filter((other) => other.slug !== product.slug)
    .map((other) => ({
      other,
      score: (other.type === product.type ? 3 : 0) + other.occasions.filter((o) => product.occasions.includes(o)).length + other.popularity / 100,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(({ other }) => other);
}

/** Why a product can't be bought, or null if it can. */
export function unavailableReason(product: AdminProduct | undefined, data: ShopData) {
  if (!product || product.hidden) return "This item is no longer available.";
  const section = sectionForType(product.type);
  if (section && !data.sections[section]) return `${sectionInfo[section].label} are not available right now.`;
  if (product.soldOut) return "Sold out for now.";
  return null;
}

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
