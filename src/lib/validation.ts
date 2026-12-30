// Zod schemas for everything the API accepts. Plain module: shared by route handlers and tests.

import { z } from "zod";
import { paletteIds, snowAmounts } from "@/lib/theme";
import { colours, occasions, productTypes } from "@/lib/catalog";
import { normalizeBdPhone } from "@/lib/delivery";
import { MAX_SAVED_ADDRESSES, orderChannels } from "@/lib/order-model";
import { defaultShopData } from "@/lib/shop-model";
import { siteContentShape } from "@/lib/site-content";
import { contactTopics } from "@/lib/messages";
import { memberRoles } from "@/lib/team";

// ---------- Building blocks ----------

const text = (max: number) => z.string().max(max);
const id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const optionalDate = z.union([z.literal(""), isoDate]);
const money = z.number().int().min(0).max(1_000_000);

/** Photos are files in /public or images the admin uploaded (stored as data URLs). Nothing else. */
export const imageSrc = z
  .string()
  .max(700_000)
  .refine(
    (src) => src === "" || /^\/[\w\-./]{1,200}$/.test(src) && !src.includes("..") || /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(src),
    "Photos must be uploaded files.",
  );

const typeEnum = z.enum(productTypes.map((t) => t.slug) as [string, ...string[]]);
const occasionEnum = z.enum(occasions.map((o) => o.slug) as [string, ...string[]]);
const colourEnum = z.enum(colours.map((c) => c.slug) as [string, ...string[]]);
export const paymentEnum = z.enum(["bkash", "nagad", "card", "cod"]);

// ---------- Orders ----------

const cartLine = z.object({
  id: text(64).optional(),
  slug: text(80),
  sizeId: text(20),
  addons: z.array(text(40)).max(10).default([]),
  message: text(300).default(""),
  qty: z.number().int().min(1).max(10),
});

const recipient = z.object({
  name: text(80),
  phone: text(20),
  area: text(60),
  address: text(300),
  landmark: text(120).default(""),
});

export const orderInputSchema = z.object({
  lines: z.array(cartLine).min(1).max(30),
  delivery: z.object({ date: text(10), slot: text(30) }),
  sender: z.object({ name: text(80), phone: text(20), email: text(120), anonymous: z.boolean().default(false) }),
  recipient,
  payment: paymentEnum,
  /** bKash / Nagad paid by hand: the number the customer sent from and the transaction id from their SMS. */
  wallet: z.object({ from: text(20), trxId: text(30) }).nullable().optional(),
  couponCode: text(30).optional().nullable(),
  saveAddress: z.object({ label: text(40) }).nullable().optional(),
  turnstileToken: text(2048).optional(),
  /** Made by the checkout and repeated when the same order is sent again after a dropped connection. */
  requestKey: z.uuid().optional(),
});

/**
 * An order the team types in (phone call, WhatsApp…). Prices are what they agreed with the customer.
 * A line's `id` is only used when editing: it says which saved line this is.
 */
export const manualOrderSchema = z
  .object({
    requestKey: z.uuid(),
    channel: z.enum(orderChannels),
    lines: z
      .array(
        z.discriminatedUnion("kind", [
          z.object({ kind: z.literal("product"), id: id.optional(), slug, sizeId: text(20), addons: z.array(text(40)).max(10), message: text(300).trim(), qty: z.number().int().min(1).max(500), price: money }).strict(),
          z
            .object({
              kind: z.literal("custom"),
              id: id.optional(),
              name: text(100).trim().min(1),
              detail: text(500).trim(),
              message: text(300).trim(),
              qty: z.number().int().min(1).max(500),
              price: money,
              /** Private: the shop the item is bought from. */
              shop: text(80).trim(),
              shopPhone: text(30).trim(),
            })
            .strict(),
        ]),
      )
      .min(1)
      .max(30),
    sender: z.object({ name: text(80).trim(), phone: text(20), email: text(120).trim().toLowerCase(), anonymous: z.boolean() }).strict(),
    recipient: z.object({ name: text(80).trim(), phone: text(20), area: text(60).trim(), address: text(300).trim(), landmark: text(120).trim() }).strict(),
    delivery: z.object({ date: isoDate, slot: text(64) }).strict(),
    deliveryFee: money,
    discount: money,
    payment: z.enum(["cod", "bkash", "nagad"]),
    /** Taka already received. */
    received: money,
    trxId: text(30),
    status: z.number().int().min(0).max(3),
    /** Private: only the team sees it. */
    note: text(1000).trim(),
  })
  .strict();
export type ManualOrderInput = z.infer<typeof manualOrderSchema>;

/** The same form for an order already saved. Its status is changed in the order's details, not here. */
export const manualOrderEditSchema = manualOrderSchema.omit({ status: true }).extend({
  /** The order as it was when the form was opened: refused if someone changed it since. */
  seen: z.object({ revision: text(64), paymentStatus: text(20) }).strict(),
});
export type ManualOrderEdit = z.infer<typeof manualOrderEditSchema>;

export const couponValidateSchema = z.object({
  code: text(30).min(1),
  lines: z.array(cartLine).max(30),
});

export const orderLookupSchema = z.object({
  id: text(20).min(1),
  phone: text(20).min(8),
});

export const orderAdminPatchSchema = z
  .object({
    status: z.number().int().min(0).max(3).optional(),
    paymentStatus: z.enum(["pending", "paid", "failed", "refunded"]).optional(),
  })
  .refine((v) => v.status !== undefined || v.paymentStatus !== undefined, "Nothing to change.");

// ---------- Contact form and newsletter ----------

const email = z.string().trim().toLowerCase().max(120).regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Enter a valid email address.");

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email,
  topic: z.enum(contactTopics),
  order: z.string().trim().toUpperCase().max(20).regex(/^(PG-[A-Z0-9]{6,10})?$/, "Check the order number (e.g. PG-ABCD2345).").default(""),
  message: z.string().trim().min(10, "Write a short message (10 characters or more).").max(2000),
  /** Hidden field people never see: bots that fill it in are ignored. */
  website: z.string().max(200).optional(),
});

export const newsletterSchema = z.object({
  email,
  website: z.string().max(200).optional(),
});

export const messagePatchSchema = z.object({ status: z.enum(["new", "done"]) }).strict();

// ---------- Team (owner) ----------

const teamRole = z.enum(memberRoles);
export const teamAddSchema = z
  .object({
    name: text(60).trim().min(1, "Enter their name."),
    email: text(120).trim().toLowerCase().pipe(z.email("Enter a valid email.")),
    role: teamRole,
  })
  .strict();
export const teamRoleSchema = z.object({ role: teamRole }).strict();

// ---------- Where products are bought (admin) ----------

const productSource = z.object({
  shop: text(80).trim().min(1, "Enter the shop name."),
  phone: text(30).trim().optional(),
  note: text(300).trim().optional(),
});

/** Set (or clear, with source: null) the shop a product is bought from. `previousSlug` moves it after a rename. */
export const sourcingPatchSchema = z.object({
  slug,
  previousSlug: slug.optional(),
  source: productSource.nullable(),
});

// ---------- Coupons (admin) ----------

export const couponSchema = z
  .object({
    code: z.string().regex(/^[A-Z0-9_-]{3,24}$/),
    description: z.string().trim().min(1).max(80),
    kind: z.enum(["percent", "amount"]),
    value: z.number().int().min(1).max(1_000_000),
    maxDiscount: money,
    minSubtotal: money,
    scope: z.enum(["all", "types", "products"]),
    types: z.array(typeEnum).max(20),
    products: z.array(slug).max(200),
    startDate: optionalDate,
    endDate: optionalDate,
    enabled: z.boolean(),
    signedInOnly: z.boolean(),
    inWallet: z.boolean(),
    welcome: z.boolean(),
    perUserLimit: z.number().int().min(0).max(1000),
    totalLimit: z.number().int().min(0).max(1_000_000),
    createdAt: text(40).optional(),
  })
  .refine((c) => c.kind !== "percent" || c.value <= 90, { message: "Use a percentage from 1 to 90.", path: ["value"] })
  .refine((c) => !c.startDate || !c.endDate || c.endDate >= c.startDate, { message: "The end date is before the start date.", path: ["endDate"] })
  .refine((c) => c.scope !== "types" || c.types.length > 0, { message: "Pick at least one product type.", path: ["types"] })
  .refine((c) => c.scope !== "products" || c.products.length > 0, { message: "Pick at least one product.", path: ["products"] });

// ---------- Customer profile ----------

const savedAddress = recipient.extend({ id: id, label: text(40) });
const reminder = z.object({ id: id, name: text(80), occasion: text(40), date: isoDate });

export const profilePatchSchema = z
  .object({
    name: text(80),
    phone: z.union([z.literal(""), z.string().regex(/^01[3-9]\d{8}$/)]),
    addresses: z.array(savedAddress).max(MAX_SAVED_ADDRESSES),
    wishlist: z.array(slug).max(100),
    reminders: z.array(reminder).max(50),
  })
  .partial()
  .strict();

// ---------- Shop data (admin) ----------

const size = z.object({ id: z.enum(["classic", "deluxe", "grand"]), label: text(40), detail: text(80), price: money });

const product = z.object({
  slug,
  name: text(100).min(1),
  type: typeEnum,
  occasions: z.array(occasionEnum).max(20),
  colours: z.array(colourEnum).max(10),
  tagline: text(200),
  description: text(4000),
  sizes: z.array(size).min(1).max(3),
  images: z.array(imageSrc).min(1).max(10),
  included: z.array(text(160)).max(20),
  rating: z.number().min(0).max(5),
  reviewCount: z.number().int().min(0).max(1_000_000),
  popularity: z.number().min(0).max(100_000),
  badge: z.enum(["Best seller", "New", "Florist's pick", "Limited"]).optional(),
  sameDay: z.boolean(),
  hidden: z.boolean().optional(),
  soldOut: z.boolean().optional(),
  custom: z.boolean().optional(),
});

const addon = z.object({
  id,
  name: text(60).min(1),
  detail: text(120),
  price: money,
  icon: text(16),
  enabled: z.boolean(),
  section: z.literal("plants").optional(),
});

const delivery = z.object({
  zones: z
    .array(z.object({ id, label: text(60), areas: z.array(text(60)).max(200), fee: money, cod: z.boolean(), freeOver: z.boolean() }))
    .min(1)
    .max(20),
  slots: z.array(z.object({ id, label: text(80), start: z.number().int().min(0).max(24 * 60), surcharge: money, enabled: z.boolean() })).min(1).max(12),
  cutoffMinutes: z.number().int().min(0).max(24 * 60),
  leadMinutes: z.number().int().min(0).max(24 * 60),
  freeThreshold: money,
  bookableDays: z.number().int().min(1).max(90),
});

const review = z.object({
  id,
  product: slug,
  name: text(60),
  area: text(60),
  rating: z.number().int().min(1).max(5),
  date: isoDate,
  title: text(120),
  body: text(2000),
  occasion: text(60),
  hidden: z.boolean().optional(),
});

const offer = z.object({
  id,
  name: text(40),
  kind: z.enum(["percent", "amount"]),
  value: z.number().int().min(0).max(1_000_000),
  scope: z.enum(["all", "types", "products"]),
  types: z.array(typeEnum).max(20),
  products: z.array(slug).max(200),
  startDate: optionalDate,
  endDate: optionalDate,
  enabled: z.boolean(),
});

const imageKeys = new Set(["image", "logo"]);

/**
 * Same keys and value types as `template` (the defaults), allowing gaps. Used for the page words
 * (site, content), which are large but have a fixed shape. Photo fields must be safe image sources.
 */
function matchesShape(value: unknown, template: unknown, key: string, depth = 0): string | null {
  if (depth > 8) return "too deeply nested";
  if (typeof template === "string") {
    if (typeof value !== "string") return `${key} must be text`;
    if (value.length > 6000) return `${key} is too long`;
    if (imageKeys.has(key) && !imageSrc.safeParse(value).success) return `${key} must be an uploaded photo`;
    return null;
  }
  if (typeof template === "number") return typeof value === "number" && Number.isFinite(value) ? null : `${key} must be a number`;
  if (typeof template === "boolean") return typeof value === "boolean" ? null : `${key} must be on or off`;
  if (Array.isArray(template)) {
    if (!Array.isArray(value) || value.length > 100) return `${key} must be a list (100 items at most)`;
    const itemTemplate = template[0] ?? "";
    for (const item of value) {
      const problem = matchesShape(item, itemTemplate, key, depth + 1);
      if (problem) return problem;
    }
    return null;
  }
  if (template && typeof template === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) return `${key} must be a group of fields`;
    for (const [k, v] of Object.entries(value)) {
      if (!(k in template)) return `unknown field ${key}.${k}`;
      const problem = matchesShape(v, (template as Record<string, unknown>)[k], k, depth + 1);
      if (problem) return problem;
    }
    return null;
  }
  return null;
}

const shaped = (template: unknown, name: string) =>
  z.unknown().superRefine((value, ctx) => {
    const problem = matchesShape(value, template, name);
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  });

const walletAccountSchema = z
  .object({
    number: text(20).refine((value) => value.trim() === "" || normalizeBdPhone(value) !== null, "Enter a Bangladeshi mobile number, e.g. 01886500542."),
    kind: z.enum(["personal", "agent", "merchant"]),
  })
  .strict();

export const shopPatchSchema = z
  .object({
    closure: z
      .object({
        on: z.boolean(),
        title: text(80).trim().min(1, "Write a heading for the closed page."),
        message: text(500).trim(),
        reopens: text(80).trim(),
      })
      .strict(),
    sections: z.object({ plants: z.boolean() }).strict(),
    sizeChoice: z.boolean(),
    occasions: z.partialRecord(occasionEnum, z.boolean()),
    payments: z.partialRecord(paymentEnum, z.boolean()),
    paymentAccounts: z.object({ bkash: walletAccountSchema, nagad: walletAccountSchema }).strict(),
    products: z.array(product).max(300),
    addons: z.array(addon).max(50),
    delivery,
    content: shaped(defaultShopData.content, "content"),
    site: shaped(siteContentShape, "site"),
    reviews: z.array(review).max(500),
    offers: z.array(offer).max(100),
    theme: z
      .object({
        palette: z.enum(paletteIds),
        winter: z
          .object({
            on: z.boolean(),
            snow: z.boolean(),
            snowAmount: z.enum(snowAmounts),
            frost: z.boolean(),
            banner: z.string().max(120),
          })
          .strict(),
      })
      .strict(),
  })
  .partial()
  .strict();

/** First problem in a failed parse, as a short sentence for the admin. */
export function firstIssue(error: z.ZodError) {
  const issue = error.issues[0];
  if (!issue) return "Invalid data.";
  const path = issue.path.join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
}
