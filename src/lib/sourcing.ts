// Where the shop buys each product (it resells them). Admin-only: kept out of the public shop data.
//  - private/sourcing         { products: { [slug]: ProductSource } }  — current supplier per product
//  - orderSources/{orderId}   OrderSources                              — supplier copied onto each order line when it was placed

export type ProductSource = {
  /** Shop or supplier the product is bought from. */
  shop: string;
  /** Their phone number, to call in the order. */
  phone?: string;
  /** Anything else: market stall, contact person, buying price… */
  note?: string;
};

export type Sourcing = { products: Record<string, ProductSource> };

export type OrderLineSource = {
  lineId: string;
  slug: string;
  /** Product name and size when the order was placed (the product may change later). */
  name: string;
  size: string;
  qty: number;
  shop: string;
  phone?: string;
  note?: string;
};

export type OrderSources = {
  orderId: string;
  placedAt: string;
  /** Missing on orders placed before suppliers were recorded. */
  lines?: OrderLineSource[];
  /** SSLCommerz marked the payment as risky (risk_level 1). Check it before sending the order. */
  paymentRisk?: string;
  /** Orders added by hand: the team's private note, and who added it. */
  note?: string;
  addedBy?: string;
  /** Who last edited it, and when. */
  editedBy?: string;
  editedAt?: string;
};

export const SOURCING_DOC = "private/sourcing";
export const ORDER_SOURCES = "orderSources";

export const emptySourcing: Sourcing = { products: {} };

export function normalizeSourcing(raw: unknown): Sourcing {
  const products = (raw as Partial<Sourcing> | undefined)?.products;
  return { products: products && typeof products === "object" ? products : {} };
}

/** Every shop name used so far, A–Z (for the "bought from" suggestions). */
export function knownShops(sourcing: Sourcing) {
  return [...new Set(Object.values(sourcing.products).map((s) => s.shop.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

/** The phone number last saved for a shop name, to fill it in when the same shop is picked again. */
export function phoneForShop(sourcing: Sourcing, shop: string) {
  const key = shop.trim().toLowerCase();
  return Object.values(sourcing.products).find((s) => s.shop.trim().toLowerCase() === key && s.phone)?.phone ?? "";
}

export const NO_SHOP = "Shop not set";

/** Group an order's lines by the shop to buy them from (a shopping list per shop). */
export function groupByShop<T extends { shop: string }>(lines: T[]) {
  const groups = new Map<string, T[]>();
  for (const line of lines) {
    const key = line.shop.trim() || NO_SHOP;
    groups.set(key, [...(groups.get(key) ?? []), line]);
  }
  return [...groups.entries()].sort(([a], [b]) => (a === NO_SHOP ? 1 : b === NO_SHOP ? -1 : a.localeCompare(b)));
}
