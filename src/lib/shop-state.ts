"use client";

import { getShopData, type ShopData } from "@/lib/shop-data";
import * as model from "@/lib/order-model";
import type { CartLine, Order } from "@/lib/order-model";
import { createStore } from "@/lib/store";

export type { CartLine, Order, OrderStatus, Recipient } from "@/lib/order-model";
export { orderProgress, orderSteps } from "@/lib/order-model";

export type DeliveryChoice = { date: string | null; slot: string | null };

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

export const linePrice = (line: Pick<CartLine, "slug" | "sizeId" | "addons">, data: ShopData = getShopData()) => model.linePrice(line, data);
export const lineSaving = (line: Pick<CartLine, "slug" | "sizeId">, data: ShopData = getShopData()) => model.lineSaving(line, data);
export const cartSavings = (lines: CartLine[], data: ShopData = getShopData()) => model.cartSavings(lines, data);
export const cartCount = model.cartCount;
export const cartSubtotal = (lines: CartLine[], data: ShopData = getShopData()) => model.cartSubtotal(lines, data);
export const cartAllSameDay = (lines: CartLine[], data: ShopData = getShopData()) => model.cartAllSameDay(lines, data);
export const lineProblem = (line: CartLine, data: ShopData) => model.lineProblem(line, data);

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

/** Orders placed in this browser (a copy; the real order is in the database). */
export const findOrder = (id: string) => ordersStore.get().find((order) => order.id.toLowerCase() === id.trim().toLowerCase());

/** Keep the browser copy of an order up to date (e.g. after reading its latest status). */
export function rememberOrder(order: Order) {
  ordersStore.set((orders) => (orders.some((o) => o.id === order.id) ? orders.map((o) => (o.id === order.id ? { ...o, ...order } : o)) : [order, ...orders]));
}
