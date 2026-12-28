// Pages made for one search each ("rose bouquet Dhaka", "birthday flower delivery"…), at /flowers/<slug>.
// This file is the light part the menus and footer need; the words are in landing-copy.ts.
// A page only exists while the shop really sells what it promises.

import type { Colour, OccasionSlug, ProductType } from "@/lib/catalog";
import { visibleProducts, type AdminProduct, type ShopData } from "@/lib/shop-model";

export type LandingGroup = "flower" | "colour" | "occasion" | "service";

export type Landing = {
  slug: string;
  /** Link text. */
  label: string;
  group: LandingGroup;
  pick: (product: AdminProduct) => boolean;
  /** The occasion this page covers: /occasions/<slug> then points search engines here. */
  occasion?: OccasionSlug;
  /** The flower type or colour this page covers: menus and breadcrumbs link here, not to the /shop filter. */
  type?: ProductType;
  colour?: Colour;
  /** Flower name for lists, as in "roses, lilies and gerberas". */
  flowers?: string;
  /** Something besides stock that must be switched on. */
  needs?: (data: ShopData) => boolean;
};

const named = (word: RegExp) => (product: AdminProduct) => word.test(product.name) || word.test(product.description);
/** Bouquets where the colour is one of the two main ones: a touch of white doesn't make a white bouquet. */
const mainlyIn = (colour: Colour) => (product: AdminProduct) => product.colours.slice(0, 2).includes(colour);
const forOccasion = (slug: OccasionSlug) => (product: AdminProduct) => product.occasions.includes(slug);

export const midnightSlot = (data: ShopData) => data.delivery.slots.find((slot) => slot.id === "midnight" && slot.enabled);

export const landings: Landing[] = [
  { slug: "rose-bouquets", label: "Rose bouquets", group: "flower", flowers: "roses", type: "roses", pick: named(/\broses?\b/i) },
  { slug: "lily-bouquets", label: "Lily bouquets", group: "flower", flowers: "lilies", type: "lilies", pick: named(/\b(lily|lilies)\b/i) },
  { slug: "gerbera-bouquets", label: "Gerbera bouquets", group: "flower", flowers: "gerberas", type: "gerberas", pick: named(/\bgerberas?\b/i) },
  { slug: "chrysanthemum-bouquets", label: "Chrysanthemum bouquets", group: "flower", flowers: "chrysanthemums", pick: named(/\bchrysanthemums?\b/i) },
  { slug: "mixed-flower-bouquets", label: "Mixed flower bouquets", group: "flower", type: "mixed", pick: (product) => product.type === "mixed" },
  { slug: "flower-bag-bouquets", label: "Flower bag bouquets", group: "flower", pick: (product) => /\bhandbag\b/i.test(product.name) },
  { slug: "red-flower-bouquets", label: "Red flowers", group: "colour", colour: "red", pick: mainlyIn("red") },
  { slug: "pink-flower-bouquets", label: "Pink flowers", group: "colour", colour: "pink", pick: mainlyIn("pink") },
  { slug: "white-flower-bouquets", label: "White flowers", group: "colour", colour: "white", pick: mainlyIn("white") },
  { slug: "birthday-flowers", label: "Birthday flowers", group: "occasion", occasion: "birthday", pick: forOccasion("birthday") },
  { slug: "anniversary-flowers", label: "Anniversary flowers", group: "occasion", occasion: "anniversary", pick: forOccasion("anniversary") },
  { slug: "valentines-day-flowers", label: "Valentine's Day flowers", group: "occasion", occasion: "love", pick: forOccasion("love") },
  { slug: "mothers-day-flowers", label: "Flowers for Ammu", group: "occasion", occasion: "mothers-day", pick: forOccasion("mothers-day") },
  { slug: "congratulations-flowers", label: "Congratulations flowers", group: "occasion", occasion: "congratulations", pick: forOccasion("congratulations") },
  { slug: "get-well-soon-flowers", label: "Get well soon flowers", group: "occasion", occasion: "get-well", pick: forOccasion("get-well") },
  { slug: "midnight-flower-delivery", label: "Midnight flower delivery", group: "service", needs: (data) => !!midnightSlot(data), pick: () => true },
  { slug: "flower-bouquet-price", label: "Flower bouquet prices", group: "service", pick: () => true },
  { slug: "best-flower-shop-in-dhaka", label: "Choosing a flower shop in Dhaka", group: "service", pick: () => true },
];

/** The products on a landing page, most popular first. Plants are not flowers to give in a bouquet. */
export const landingProducts = (landing: Landing, data: ShopData) =>
  visibleProducts(data)
    .filter((product) => product.type !== "plants" && !product.soldOut && landing.pick(product))
    .sort((a, b) => b.popularity - a.popularity);

/** One lonely bouquet is a product page, not a collection. */
export const landingOpen = (landing: Landing, data: ShopData) => (landing.needs?.(data) ?? true) && landingProducts(landing, data).length >= 2;

export const openLandings = (data: ShopData) => landings.filter((landing) => landingOpen(landing, data));

export const findLanding = (slug: string) => landings.find((landing) => landing.slug === slug);

export const landingPath = (landing: Landing) => `/flowers/${landing.slug}`;

/** Where a flower type or colour is shown: its own page if it is open, or else the filtered shop. */
export const typePath = (type: ProductType, data: ShopData) => {
  const landing = openLandings(data).find((item) => item.type === type);
  return landing ? landingPath(landing) : `/shop?type=${type}`;
};
export const colourPath = (colour: Colour, data: ShopData) => {
  const landing = openLandings(data).find((item) => item.colour === colour);
  return landing ? landingPath(landing) : `/shop?colour=${colour}`;
};

/** The flower and colour pages a product is on. */
export const landingsOf = (product: AdminProduct, data: ShopData) =>
  openLandings(data).filter((landing) => (landing.group === "flower" || landing.group === "colour") && landing.pick(product));

/** The search page that stands in for an occasion, if it is open. */
export const landingForOccasion = (slug: OccasionSlug, data: ShopData) => openLandings(data).find((landing) => landing.occasion === slug);
