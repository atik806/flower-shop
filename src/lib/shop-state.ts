"use client";

import { type Size } from "@/lib/catalog";
import { findAddon, findProduct, getShopData, sizePricing, unavailableReason, type ShopData } from "@/lib/shop-data";
import { createStore } from "@/lib/store";

export type CartLine = {
  id: string;
  slug: string;
  sizeId: Size["id"];
  addons: string[];
  message: string;
  qty: number;
};

export type DeliveryChoice = { date: string | null; slot: string | null };

export type Recipient = {
  name: string;
  phone: string;
  area: string;
  address: string;
  landmark: string;
};

export type Order = {
  id: string;
  placedAt: string;
  lines: CartLine[];
  delivery: { date: string; slot: string };
  sender: { name: string; phone: string; email: string; anonymous: boolean };
  recipient: Recipient;
  payment: "bkash" | "nagad" | "card" | "cod";
  subtotal: number;
  deliveryFee: number;
  surcharge: number;
  total: number;
  /** Set by the admin (0 placed … 3 delivered). Without it the demo advances by time. */
  status?: OrderStatus;
  demo?: boolean;
};

export type OrderStatus = 0 | 1 | 2 | 3;

export type Reminder = { id: string; name: string; occasion: string; date: string };

export const cartStore = createStore<CartLine[]>("phoolghor-cart", []);
export const wishlistStore = createStore<string[]>("phoolghor-wishlist", []);
export const deliveryStore = createStore<DeliveryChoice>("phoolghor-delivery", { date: null, slot: null });
export const ordersStore = createStore<Order[]>("phoolghor-orders", []);
export const remindersStore = createStore<Reminder[]>("phoolghor-reminders", []);

// UI state (not persisted)
export const cartOpenStore = createStore<boolean>("ui-cart-open", false, false);
export type Toast = { id: number; title: string; body?: string };
export const toastStore = createStore<Toast[]>("ui-toasts", [], false);

export function toast(title: string, body?: string) {
  const id = Date.now() + Math.random();
  toastStore.set((current) => [...current.slice(-2), { id, title, body }]);
  window.setTimeout(() => toastStore.set((current) => current.filter((item) => item.id !== id)), 3800);
}

export function linePrice(line: Pick<CartLine, "slug" | "sizeId" | "addons">, data: ShopData = getShopData()) {
  const product = findProduct(line.slug, data);
  const addonTotal = line.addons.reduce((sum, id) => sum + (findAddon(id, data)?.price ?? 0), 0);
  return (product ? sizePricing(product, line.sizeId, data).price : 0) + addonTotal;
}

/** Taka saved on one unit of a line by a live offer. */
export function lineSaving(line: Pick<CartLine, "slug" | "sizeId">, data: ShopData = getShopData()) {
  const product = findProduct(line.slug, data);
  return product ? sizePricing(product, line.sizeId, data).saving : 0;
}

export const cartSavings = (lines: CartLine[], data: ShopData = getShopData()) => lines.reduce((sum, line) => sum + lineSaving(line, data) * line.qty, 0);

export const cartCount = (lines: CartLine[]) => lines.reduce((sum, line) => sum + line.qty, 0);
export const cartSubtotal = (lines: CartLine[], data: ShopData = getShopData()) => lines.reduce((sum, line) => sum + linePrice(line, data) * line.qty, 0);
export const cartAllSameDay = (lines: CartLine[], data: ShopData = getShopData()) => lines.every((line) => findProduct(line.slug, data)?.sameDay ?? false);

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

export function addToCart(line: Omit<CartLine, "id" | "qty">, qty = 1) {
  cartStore.set((current) => {
    const sameIndex = current.findIndex(
      (item) => item.slug === line.slug && item.sizeId === line.sizeId && item.message === line.message && item.addons.join() === [...line.addons].sort().join(),
    );
    if (sameIndex >= 0) return current.map((item, index) => (index === sameIndex ? { ...item, qty: Math.min(10, item.qty + qty) } : item));
    return [...current, { ...line, addons: [...line.addons].sort(), id: crypto.randomUUID(), qty }];
  });
}

export const updateLine = (id: string, patch: Partial<CartLine>) =>
  cartStore.set((current) => current.map((line) => (line.id === id ? { ...line, ...patch } : line)));

export const removeLine = (id: string) => cartStore.set((current) => current.filter((line) => line.id !== id));

export function toggleWishlist(slug: string) {
  const saved = wishlistStore.get().includes(slug);
  wishlistStore.set((current) => (saved ? current.filter((item) => item !== slug) : [...current, slug]));
  return !saved;
}

export function newOrderId() {
  return `PG-${Math.floor(100000 + Math.random() * 900000)}`;
}

export const findOrder = (id: string) => ordersStore.get().find((order) => order.id.toLowerCase() === id.trim().toLowerCase());

/** Demo tracking: status advances with time since the order was placed. */
export const orderSteps = ["Order placed", "Being arranged", "Out for delivery", "Delivered"] as const;

export function orderProgress(order: Order, now = Date.now()): OrderStatus {
  if (order.status !== undefined) return order.status;
  const minutes = (now - new Date(order.placedAt).getTime()) / 60000;
  if (minutes < 2) return 0;
  if (minutes < 6) return 1;
  if (minutes < 12) return 2;
  return 3;
}

/** Admin: set an order's status. Updates the customer's confirmation and tracking pages too. */
export function updateOrderStatus(id: string, status: OrderStatus) {
  const apply = (orders: Order[]) => orders.map((order) => (order.id === id ? { ...order, status } : order));
  if (ordersStore.get().some((order) => order.id === id)) ordersStore.set(apply);
  else demoOrdersStore.set((orders) => (orders ? apply(orders) : orders));
}

/** Sample orders so the admin isn't empty. Kept apart from the customer's own orders. */
export const demoOrdersStore = createStore<Order[] | null>("phoolghor-demo-orders", null);
