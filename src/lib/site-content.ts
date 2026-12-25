// Words, photos and lists the admin can edit outside the catalogue.
// The values here are the seed; the admin's edits are stored in shop-data.ts.

import { occasions, type OccasionSlug } from "@/lib/catalog";

export type TextItem = { title: string; text: string };
export type Heading = { eyebrow: string; title: string };
export type Stat = { value: string; label: string };
export type FaqGroup = { title: string; items: { q: string; a: string }[] };
export type PlantGuide = { name: string; image: string; text: string };
export type OccasionContent = { label: string; intro: string; image: string };

export type SiteContent = {
  brand: { logo: string; footerText: string; newsletterTitle: string; newsletterText: string; copyright: string };
  home: {
    /** {cutoff} and {payments} are filled in from the delivery and payment settings. */
    promises: TextItem[];
    occasions: Heading;
    bestSellers: Heading;
    /** Shown in place of the occasion tiles when every occasion is switched off. */
    allFlowers: Heading;
    /** No longer shown on the home page; kept so older saved content still validates. */
    celebration: Heading & { highlight: string; text: string; image: string };
    sameDay: Heading;
    plants: Heading;
    how: Heading & { highlight: string; text: string; steps: TextItem[] };
    reviews: Heading & { rating: number; count: number };
    /** {slots} is filled in with the number of delivery slots. */
    areas: Heading & { text: string };
    reminder: { title: string; text: string; button: string };
  };
  product: {
    seasonalNote: string;
    popularLabel: string;
    messagePlaceholder: string;
    messageIdeas: string[];
    trustBadges: string[];
    flowerCare: string;
    plantCare: string;
    deliveryExtra: string;
  };
  occasions: Record<OccasionSlug, OccasionContent>;
  about: Heading & { intro: string; heading: string; body: string; image: string; stats: Stat[]; note: string };
  faq: Heading & { intro: string; groups: FaqGroup[] };
  care: Heading & { intro: string; flowersTitle: string; tips: TextItem[]; plantsTitle: string; plants: PlantGuide[] };
};

export const defaultSiteContent: SiteContent = {
  brand: {
    logo: "",
    footerText: "Hand-tied flowers and plants, delivered across Dhaka by our own riders since 2019.",
    newsletterTitle: "A little beauty, in your inbox.",
    newsletterText: "Seasonal arrivals, care tips and early access to Valentine's and Eid collections.",
    copyright: "© 2026 Phool Ghor. All rights reserved.",
  },
  home: {
    promises: [
      { title: "Same-day delivery", text: "Order by {cutoff}, anywhere in Dhaka city" },
      { title: "Photo before delivery", text: "See your flowers before they leave" },
      { title: "7-day freshness promise", text: "Wilting early? We replace it, free" },
      { title: "Pay your way", text: "{payments}" },
    ],
    occasions: { eyebrow: "Shop by occasion", title: "What are we celebrating?" },
    bestSellers: { eyebrow: "Best sellers", title: "Dhaka's favourites" },
    allFlowers: { eyebrow: "Fresh today", title: "All our flowers" },
    celebration: {
      eyebrow: "Celebration flowers",
      title: "Make it a",
      highlight: "celebration.",
      text: "Birthdays, anniversaries and big news deserve our grandest hand-tied arrangements. Add balloons, a teddy or a glass vase in one click.",
      image: "/products/grand-celebration.jpg",
    },
    sameDay: { eyebrow: "Arrives today", title: "Same-day picks" },
    plants: { eyebrow: "Gifts that keep growing", title: "Plants" },
    how: {
      eyebrow: "How it works",
      title: "Good flowers.",
      highlight: "No guesswork.",
      text: "Every Phool Ghor order is made by a florist, checked by a second pair of eyes and photographed before it leaves the studio.",
      steps: [
        { title: "Choose and personalise", text: "Pick a bouquet and add extras like a vase or chocolates. Write your message and we hand-write it on our card." },
        { title: "We arrange it fresh", text: "A florist hand-ties your order that morning with stems from our studio cold room. We send you a photo before it leaves." },
        { title: "Delivered with care", text: "Our own riders call ahead, carry flowers upright in cooled boxes and hand them over in your chosen slot." },
      ],
    },
    reviews: { eyebrow: "Kind words", title: "What our customers say", rating: 0, count: 0 },
    areas: {
      eyebrow: "Where we deliver",
      title: "All across Dhaka, by our own riders",
      text: "{slots} delivery slots a day, including a midnight surprise slot. Pay by bKash Send Money, or cash on delivery in Dhaka city.",
    },
    reminder: { title: "Never miss a birthday again", text: "Save important dates and we'll remind you a few days before.", button: "Set a reminder" },
  },
  product: {
    seasonalNote: "Flowers are seasonal. If a stem is unavailable, our florist swaps it for one of equal or higher value in the same colours and style.",
    popularLabel: "Popular",
    messagePlaceholder: "Write your message. We hand-write it on a Phool Ghor card.",
    messageIdeas: ["Happy birthday! Wishing you the most beautiful year.", "Happy anniversary, my love. Here's to forever.", "Thinking of you and sending love.", "Congratulations! So proud of you."],
    trustBadges: ["7-day freshness promise", "Photo before delivery", "bKash or cash on delivery"],
    flowerCare: "Trim 2 cm off each stem at an angle, place in fresh water with the flower food sachet and change the water every two days. Keep away from direct sun, fruit and the AC. Most arrangements last 5–8 days.",
    plantCare: "Keep in bright, indirect light and away from AC vents. Water when the top 2 cm of soil is dry, roughly once a week, and never leave the pot standing in water.",
    deliveryExtra: "We call the recipient before arriving and send you a photo of the arrangement before it leaves our studio.",
  },
  occasions: Object.fromEntries(occasions.map(({ slug, label, intro, image }) => [slug, { label, intro, image }])) as Record<OccasionSlug, OccasionContent>,
  about: {
    eyebrow: "Our story",
    title: "A small studio with big feelings",
    intro: "Phool Ghor started with one florist, one motorbike and a belief that sending flowers in Dhaka should feel as good as receiving them.",
    heading: "Fresh every morning",
    body: "Our stems arrive before dawn: roses and gerberas from growers near Jashore and Savar, tulips and orchids flown in each week. Every bouquet is hand-tied to order, never pre-made, and checked by a second florist before it goes out.\n\nWe use our own riders rather than courier services, so your flowers travel upright, cool and fast, and someone who cares hands them over.",
    image: "/products/garden-party.jpg",
    stats: [],
    note: "",
  },
  faq: {
    eyebrow: "Help",
    title: "Questions, answered",
    intro: "Can't find what you need? We reply within the hour from 9 am to 10 pm.",
    groups: [
      {
        title: "Ordering & delivery",
        items: [
          { q: "What's the cut-off for same-day delivery?", a: "Order by 2 pm Dhaka time and choose a slot that starts at least 3 hours later. Some arrangements (marked “Next day”) are made to order and need a day's notice." },
          { q: "Can I choose an exact delivery time?", a: "You pick a 3-hour slot. If you need a specific time (a surprise at a restaurant, for example), add it to your order notes via WhatsApp and we'll do our best." },
          { q: "Do you deliver at midnight?", a: "Yes. The Midnight surprise slot (11:30 pm to 12:30 am) costs ৳300 extra and is available in Dhaka city." },
          { q: "What if the recipient isn't home?", a: "Our rider calls the recipient first and then you. We can leave it with a guard or neighbour with your permission, or re-deliver the same day." },
        ],
      },
      {
        title: "Payment",
        items: [
          { q: "Which payment methods do you accept?", a: "bKash (Send Money) and cash on delivery. Cash on delivery is available in Dhaka city. For Greater Dhaka, please pay by bKash. At checkout we show our bKash number: send the total, then enter your transaction ID (TrxID)." },
          { q: "I live abroad. Can I order?", a: "Yes. We don't take international cards at the moment, so ask someone in Bangladesh to pay for you by bKash Send Money, or choose cash on delivery in Dhaka city. We'll keep you updated on WhatsApp with a photo before delivery." },
          { q: "Are prices inclusive of VAT?", a: "Yes. The price you see includes VAT. Delivery is added at checkout." },
        ],
      },
      {
        title: "Flowers & quality",
        items: [
          { q: "Will my bouquet look exactly like the photo?", a: "It will match the style, colours and size. Because flowers are seasonal, a stem may be replaced with one of equal or higher value." },
          { q: "How long will the flowers last?", a: "Most arrangements last 5–8 days with fresh water every two days. See our flower care guide." },
          { q: "What if I'm not happy?", a: "Send a photo within 24 hours of delivery. We'll replace the arrangement or refund you under our 7-day freshness promise." },
          { q: "Can I add a message?", a: "Every order includes a free message card, hand-written by our team. You can also send anonymously." },
        ],
      },
    ],
  },
  care: {
    eyebrow: "Care guide",
    title: "Make them last",
    intro: "A few small habits keep most Phool Ghor bouquets fresh for 5–8 days, even in a Dhaka summer.",
    flowersTitle: "Cut flowers",
    tips: [
      { title: "Trim the stems", text: "Cut 2 cm off each stem at an angle with a clean knife or scissors before putting them in water." },
      { title: "Fresh, cool water", text: "Use the flower food sachet and change the water every two days. Rinse the vase each time." },
      { title: "Remove low leaves", text: "Strip any leaves that would sit under the water line. They rot and shorten vase life." },
      { title: "Keep them cool", text: "Away from direct sun, the AC's blast and the fruit bowl (ripening fruit makes flowers wilt faster)." },
      { title: "Lilies & tulips", text: "Pull off lily pollen as buds open to avoid stains. Tulips keep growing in the vase, so trim them often." },
      { title: "Roses drooping?", text: "Re-cut the stem and stand the rose in deep, cool water for two hours. It usually revives." },
    ],
    plantsTitle: "Plants",
    plants: [
      { name: "Orchids", image: "/products/white-orchid-plant.jpg", text: "Bright, indirect light. Water with 3 ice cubes or a light splash once a week. Never let the roots sit in water." },
      { name: "Peace lily", image: "/products/peace-lily.jpg", text: "Low to medium light. Water when the leaves start to droop slightly. Mist the leaves in dry weather." },
      { name: "ZZ plant", image: "/products/zz-plant.jpg", text: "Happy almost anywhere, even in low light. Water only when the soil is completely dry, every 2–3 weeks." },
    ],
  },
};

/** What saved content may look like: the defaults, plus an example item for lists that start empty. */
export const siteContentShape: SiteContent = {
  ...defaultSiteContent,
  about: { ...defaultSiteContent.about, stats: [{ value: "", label: "" }] },
};

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

/** Fill gaps in saved content from the defaults (objects merge deeply, lists are taken as saved). */
export function mergeContent<T>(base: T, saved: unknown): T {
  if (!isObject(base) || !isObject(saved)) return (saved === undefined || (Array.isArray(base) && !Array.isArray(saved)) ? base : saved) as T;
  const out: Record<string, unknown> = { ...base };
  for (const key of Object.keys(saved)) out[key] = key in base ? mergeContent((base as Record<string, unknown>)[key], saved[key]) : saved[key];
  return out as T;
}

/** Replace {name} tokens with values. */
export const fillTokens = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
