// Orders and basket pricing. Plain module (no "use client") so the order API prices orders
// with exactly the same code the checkout uses to show the total.

import { formatPrice } from "@/lib/addons";
import type { Size } from "@/lib/catalog";
import { deliveryFee, getSlot, zoneForArea } from "@/lib/delivery";
import { findAddon, findProduct, sizePricing, unavailableReason, type PaymentMethod, type ShopData } from "@/lib/shop-model";

export type CartLine = {
  id: string;
  slug: string;
  sizeId: Size["id"];
  addons: string[];
  message: string;
  qty: number;
};

/**
 * A line on a placed order. The server copies the product's name, size and photo onto it when the
 * order is placed, so the order still reads properly after the product is edited or deleted.
 * Orders placed before this have only the slug.
 */
export type OrderLine = CartLine & {
  name?: string;
  sizeLabel?: string;
  image?: string;
  /** Orders added by hand: the price of one, as agreed with the customer (extras included). */
  price?: number;
  /** Custom items: what to make, e.g. "30 red roses, white wrap". */
  detail?: string;
};

/** The `slug` of a custom item (not in the catalogue). Product slugs can't contain ":", so it never matches one. */
export const CUSTOM_SLUG = "custom:item";
export const isCustomLine = (line: Pick<CartLine, "slug">) => line.slug === CUSTOM_SLUG;

/** How an order that didn't come through the website reached the shop. */
export const orderChannels = ["phone", "whatsapp", "facebook", "instagram", "other"] as const;
export type OrderChannel = (typeof orderChannels)[number];
export const channelLabel: Record<OrderChannel, string> = { phone: "Phone call", whatsapp: "WhatsApp", facebook: "Facebook", instagram: "Instagram", other: "Other" };

/** Name, size and photo for an order line: the live product first, then the copy saved on the order. */
export function orderLineInfo(line: OrderLine, data: ShopData) {
  const product = findProduct(line.slug, data);
  // A saved copy without a size label means the order was placed with size choices off: no size to show.
  const noSize = line.name !== undefined && line.sizeLabel === undefined;
  return {
    product,
    name: product?.name ?? line.name ?? "Deleted product",
    size: noSize ? "" : (product?.sizes.find((s) => s.id === line.sizeId)?.label ?? line.sizeLabel ?? line.sizeId),
    image: product?.images[0] ?? line.image,
  };
}

/** "Deluxe + Chocolates" style line detail, leaving out whatever is empty. */
export const lineDetail = (size: string, addonNames: string[]) => [size, addonNames.join(", ")].filter(Boolean).join(" + ");

export type Recipient = {
  name: string;
  phone: string;
  area: string;
  address: string;
  landmark: string;
};

export type OrderStatus = 0 | 1 | 2 | 3;

export type PaymentStatus = "cod" | "pending" | "paid" | "failed" | "refunded";

/** Saved delivery addresses per customer (account page and checkout). */
export const MAX_SAVED_ADDRESSES = 10;

/** Taka the customer still has to pay (an order added by hand may have an advance). */
export function amountDue(order: Pick<Order, "total" | "paymentStatus" | "advance">) {
  if (order.paymentStatus === "paid" || order.paymentStatus === "refunded") return 0;
  return Math.max(0, order.total - (order.advance ?? 0));
}

/** Words for an order's payment, for customers and the admin. */
export function paymentStatusLabel(order: Pick<Order, "payment" | "paymentStatus" | "paymentFrom" | "total" | "advance">) {
  if (order.payment === "cod") {
    if (order.paymentStatus === "paid") return "Paid";
    return order.advance ? `Collect ${formatPrice(amountDue(order))} on delivery` : "Collect on delivery";
  }
  switch (order.paymentStatus) {
    case "paid":
      return "Paid";
    case "failed":
      return "Payment failed";
    case "refunded":
      return "Refunded";
    case "pending":
      return order.paymentFrom ? "Checking payment" : "Awaiting payment";
    default:
      return "Not confirmed";
  }
}

/** Fields a customer may see when they look an order up by number and phone (no contact details or keys). */
export function publicOrderView(order: Order): Order {
  return {
    ...order,
    lines: order.lines.map((line) => ({ ...line, message: "", detail: undefined })),
    sender: { name: order.sender.anonymous ? "" : order.sender.name.split(" ")[0], phone: "", email: "", anonymous: order.sender.anonymous },
    recipient: { ...order.recipient, name: order.recipient.name.split(" ")[0], phone: "", address: "", landmark: "" },
    trackKey: undefined,
    paymentRef: undefined,
    paymentFrom: undefined,
    paymentTo: undefined,
    uid: undefined,
  };
}

export type Order = {
  id: string;
  placedAt: string;
  lines: OrderLine[];
  delivery: { date: string; slot: string };
  sender: { name: string; phone: string; email: string; anonymous: boolean };
  recipient: Recipient;
  payment: PaymentMethod;
  /**
   * cod: the rider collects cash. pending: waiting for the online payment. paid: the gateway (or
   * the admin, for a manual transfer) confirmed it. Orders placed before this field had none.
   */
  paymentStatus?: PaymentStatus;
  /** Gateway reference for a paid order (e.g. the bank transaction id), or the bKash/Nagad TrxID the customer typed. */
  paymentRef?: string;
  /** bKash/Nagad paid by hand: the customer's wallet number and the shop number they sent to. The admin checks and marks it paid. */
  paymentFrom?: string;
  paymentTo?: string;
  paidAt?: string;
  /** Orders added by hand: taka already received when only part of the total was paid. */
  advance?: number;
  subtotal: number;
  deliveryFee: number;
  surcharge: number;
  /** Taka taken off by a coupon, or by the shop on an order added by hand (0 when none). */
  discount?: number;
  coupon?: { code: string; discount: number };
  total: number;
  /** Set by the admin (0 placed … 3 delivered). */
  status?: OrderStatus;
  /** The signed-in customer who placed it, if any. */
  uid?: string;
  /** Secret that lets the browser that placed a guest order read it back. */
  trackKey?: string;
  /** Set on orders the team added by hand: how the customer ordered. Website orders have none. */
  channel?: OrderChannel;
  /** Changes each time an order added by hand is edited, so two people can't overwrite each other's edit. */
  revision?: string;
  demo?: boolean;
};

export function linePrice(line: Pick<CartLine, "slug" | "sizeId" | "addons">, data: ShopData) {
  const product = findProduct(line.slug, data);
  const addonTotal = line.addons.reduce((sum, id) => sum + (findAddon(id, data)?.price ?? 0), 0);
  return (product ? sizePricing(product, line.sizeId, data).price : 0) + addonTotal;
}

/** Taka saved on one unit of a line by a live offer. */
export function lineSaving(line: Pick<CartLine, "slug" | "sizeId">, data: ShopData) {
  const product = findProduct(line.slug, data);
  return product ? sizePricing(product, line.sizeId, data).saving : 0;
}

export const cartSavings = (lines: CartLine[], data: ShopData) => lines.reduce((sum, line) => sum + lineSaving(line, data) * line.qty, 0);
export const cartCount = (lines: CartLine[]) => lines.reduce((sum, line) => sum + line.qty, 0);
export const cartSubtotal = (lines: CartLine[], data: ShopData) => lines.reduce((sum, line) => sum + linePrice(line, data) * line.qty, 0);
export const cartAllSameDay = (lines: CartLine[], data: ShopData) => lines.every((line) => findProduct(line.slug, data)?.sameDay ?? false);

/** Why a basket line can't be ordered any more (product hidden, section off, sold out, add-on removed), or null. */
export function lineProblem(line: CartLine, data: ShopData) {
  const reason = unavailableReason(findProduct(line.slug, data), data);
  if (reason) return reason;
  const missing = line.addons.find((id) => {
    const addon = findAddon(id, data);
    return !addon || !addon.enabled || (addon.section && !data.sections[addon.section]);
  });
  return missing ? "One of the extras on this item is no longer available." : null;
}

/** Subtotal, delivery fee and slot surcharge for a basket going to one area. */
export function orderCharges(lines: CartLine[], area: string, slot: string | null | undefined, data: ShopData) {
  const subtotal = cartSubtotal(lines, data);
  const fee = deliveryFee(zoneForArea(area, data.delivery), subtotal, data.delivery);
  const surcharge = getSlot(slot ?? undefined, data.delivery)?.surcharge ?? 0;
  return { subtotal, deliveryFee: fee, surcharge };
}

export const orderSteps = ["Order placed", "Being arranged", "Out for delivery", "Delivered"] as const;

/** Status set by the admin. Old demo orders without one advance with time since they were placed. */
export function orderProgress(order: Order, now = Date.now()): OrderStatus {
  if (order.status !== undefined) return order.status;
  const minutes = (now - new Date(order.placedAt).getTime()) / 60000;
  if (minutes < 2) return 0;
  if (minutes < 6) return 1;
  if (minutes < 12) return 2;
  return 3;
}
