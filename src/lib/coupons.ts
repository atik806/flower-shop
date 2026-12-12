// Coupon codes the admin creates and customers type at checkout.
// Plain module: the checkout shows the discount with this code, and the order API re-checks it.

import type { ProductType } from "@/lib/catalog";
import { dhakaNow } from "@/lib/delivery";
import { findProduct, type ShopData } from "@/lib/shop-model";
import { linePrice, type CartLine } from "@/lib/order-model";

export type Coupon = {
  /** Upper-case code, also the Firestore document id. */
  code: string;
  /** Short line shown to customers, e.g. "10% off your first order". */
  description: string;
  kind: "percent" | "amount";
  /** Percent (1–90) or taka off the eligible items. */
  value: number;
  /** Largest discount in taka for percent coupons; 0 = no cap. */
  maxDiscount: number;
  /** Eligible items must add up to at least this much; 0 = no minimum. */
  minSubtotal: number;
  scope: "all" | "types" | "products";
  types: ProductType[];
  products: string[];
  /** YYYY-MM-DD in Dhaka time; empty = no limit. */
  startDate: string;
  endDate: string;
  enabled: boolean;
  /** Only customers signed in with Google can use it. */
  signedInOnly: boolean;
  /** Shown in signed-in customers' "My coupons" list. */
  inWallet: boolean;
  /** Given once to every new account on first sign-in (only one coupon should have this). */
  welcome: boolean;
  /** Times one account can use it; 0 = unlimited. Needs sign-in to be enforced. */
  perUserLimit: number;
  /** Total uses across everyone; 0 = unlimited. */
  totalLimit: number;
  usedCount: number;
  createdAt: string;
};

export type CouponStatus = "live" | "scheduled" | "ended" | "off" | "used-up";

export const normalizeCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "");
export const isValidCode = (code: string) => /^[A-Z0-9_-]{3,24}$/.test(code);

export function newCoupon(): Coupon {
  return {
    code: "",
    description: "",
    kind: "percent",
    value: 10,
    maxDiscount: 0,
    minSubtotal: 0,
    scope: "all",
    types: [],
    products: [],
    startDate: "",
    endDate: "",
    enabled: true,
    signedInOnly: false,
    inWallet: false,
    welcome: false,
    perUserLimit: 0,
    totalLimit: 0,
    usedCount: 0,
    createdAt: "",
  };
}

export function couponStatus(coupon: Coupon, today = dhakaNow().date): CouponStatus {
  if (!coupon.enabled) return "off";
  if (coupon.totalLimit > 0 && coupon.usedCount >= coupon.totalLimit) return "used-up";
  if (coupon.startDate && today < coupon.startDate) return "scheduled";
  if (coupon.endDate && today > coupon.endDate) return "ended";
  return "live";
}

export const couponText = (coupon: Pick<Coupon, "kind" | "value" | "maxDiscount">) =>
  coupon.kind === "percent"
    ? `${coupon.value}% off${coupon.maxDiscount > 0 ? ` (up to ৳${coupon.maxDiscount.toLocaleString("en-IN")})` : ""}`
    : `৳${coupon.value.toLocaleString("en-IN")} off`;

function lineEligible(coupon: Coupon, line: CartLine, data: ShopData) {
  if (coupon.scope === "all") return true;
  const product = findProduct(line.slug, data);
  if (!product) return false;
  return coupon.scope === "types" ? coupon.types.includes(product.type) : coupon.products.includes(product.slug);
}

export type CouponContext = {
  signedIn: boolean;
  /** Times this account already used the code. */
  uses: number;
  /** The welcome code given to this account, if any. */
  welcomeCode?: string;
};

export type CouponResult = { ok: true; discount: number; coupon: Coupon } | { ok: false; error: string };

/** Discount a coupon gives on a basket, or why it can't be used. Delivery charges are never discounted. */
export function couponDiscount(coupon: Coupon | undefined, lines: CartLine[], data: ShopData, ctx: CouponContext, today?: string): CouponResult {
  if (!coupon) return { ok: false, error: "That code isn't valid." };
  const status = couponStatus(coupon, today);
  if (status === "off") return { ok: false, error: "That code isn't valid." };
  if (status === "scheduled") return { ok: false, error: `This code starts on ${coupon.startDate}.` };
  if (status === "ended") return { ok: false, error: "This code has expired." };
  if (status === "used-up") return { ok: false, error: "This code has been fully used." };
  if ((coupon.signedInOnly || coupon.welcome || coupon.perUserLimit > 0) && !ctx.signedIn) {
    return { ok: false, error: "Sign in with Google to use this code." };
  }
  if (coupon.welcome && ctx.welcomeCode !== coupon.code) return { ok: false, error: "This welcome code is for new accounts only." };
  if (coupon.perUserLimit > 0 && ctx.uses >= coupon.perUserLimit) {
    return { ok: false, error: coupon.perUserLimit === 1 ? "You've already used this code." : `You've used this code ${ctx.uses} times, the limit.` };
  }
  const eligible = lines.filter((line) => lineEligible(coupon, line, data)).reduce((sum, line) => sum + linePrice(line, data) * line.qty, 0);
  if (eligible <= 0) return { ok: false, error: "This code doesn't apply to the items in your basket." };
  if (coupon.minSubtotal > 0 && eligible < coupon.minSubtotal) {
    return { ok: false, error: `Spend ৳${coupon.minSubtotal.toLocaleString("en-IN")} on eligible items to use this code.` };
  }
  let discount = coupon.kind === "percent" ? Math.round((eligible * Math.min(Math.max(coupon.value, 0), 90)) / 100) : Math.max(coupon.value, 0);
  if (coupon.kind === "percent" && coupon.maxDiscount > 0) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.min(discount, eligible);
  return { ok: true, discount, coupon };
}

/** Fill gaps in a coupon read from the database. */
export function normalizeCoupon(raw: Partial<Coupon> & { code: string }): Coupon {
  return { ...newCoupon(), ...raw };
}
