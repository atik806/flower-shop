"use client";

import { getAddon } from "@/lib/addons";
import { getProduct, type Size } from "@/lib/catalog";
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
};

export type Reminder = { id: string; name: string; occasion: string; date: string };

export const cartStore = createStore<CartLine[]>("lumiere-cart", []);
export const wishlistStore = createStore<string[]>("lumiere-wishlist", []);
export const deliveryStore = createStore<DeliveryChoice>("lumiere-delivery", { date: null, slot: null });
export const ordersStore = createStore<Order[]>("lumiere-orders", []);
export const remindersStore = createStore<Reminder[]>("lumiere-reminders", []);

// UI state (not persisted)
export const cartOpenStore = createStore<boolean>("ui-cart-open", false, false);
export type Toast = { id: number; title: string; body?: string };
export const toastStore = createStore<Toast[]>("ui-toasts", [], false);

export function toast(title: string, body?: string) {
  const id = Date.now() + Math.random();
  toastStore.set((current) => [...current.slice(-2), { id, title, body }]);
  window.setTimeout(() => toastStore.set((current) => current.filter((item) => item.id !== id)), 3800);
}

export function linePrice(line: Pick<CartLine, "slug" | "sizeId" | "addons">) {
  const product = getProduct(line.slug);
  const size = product?.sizes.find((item) => item.id === line.sizeId) ?? product?.sizes[0];
  const addonTotal = line.addons.reduce((sum, id) => sum + (getAddon(id)?.price ?? 0), 0);
  return (size?.price ?? 0) + addonTotal;
}

export const cartCount = (lines: CartLine[]) => lines.reduce((sum, line) => sum + line.qty, 0);
export const cartSubtotal = (lines: CartLine[]) => lines.reduce((sum, line) => sum + linePrice(line) * line.qty, 0);
export const cartAllSameDay = (lines: CartLine[]) => lines.every((line) => getProduct(line.slug)?.sameDay ?? false);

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
  return `LM-${Math.floor(100000 + Math.random() * 900000)}`;
}

export const findOrder = (id: string) => ordersStore.get().find((order) => order.id.toLowerCase() === id.trim().toLowerCase());

/** Demo tracking: status advances with time since the order was placed. */
export const orderSteps = ["Order placed", "Being arranged", "Out for delivery", "Delivered"] as const;

export function orderProgress(order: Order, now = Date.now()) {
  const minutes = (now - new Date(order.placedAt).getTime()) / 60000;
  if (minutes < 2) return 0;
  if (minutes < 6) return 1;
  if (minutes < 12) return 2;
  return 3;
}
