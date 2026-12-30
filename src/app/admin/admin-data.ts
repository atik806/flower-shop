"use client";

import { collection, doc, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { useEffect, useSyncExternalStore } from "react";
import { db } from "@/lib/firebase/client";
import { apiError, apiFetch } from "@/lib/firebase/fetch";
import type { PaymentStatus } from "@/lib/order-model";
import { setShopDataRaw, type ShopData } from "@/lib/shop-data";
import { emptySourcing, normalizeSourcing, ORDER_SOURCES, type OrderSources, type ProductSource, type Sourcing } from "@/lib/sourcing";
import { orderProgress, type Order, type OrderStatus } from "@/lib/shop-state";
import type { ManualOrderEdit, ManualOrderInput } from "@/lib/validation";

// ---------- Live orders (newest first) ----------

let orders: Order[] = [];
let loaded = false;
let sourcing: Sourcing = emptySourcing;
let orderSources: Record<string, OrderSources> = {};
const noSources: Record<string, OrderSources> = {};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const empty: Order[] = [];

/** While the admin is signed in: follow the latest orders and the shop data in Firestore. */
export function useAdminLiveData(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const offOrders = onSnapshot(
      query(collection(db, "orders"), orderBy("placedAt", "desc"), limit(500)),
      (snap) => {
        orders = snap.docs.map((d) => d.data() as Order);
        loaded = true;
        emit();
      },
      (error) => console.error("[admin] orders", error),
    );
    const offShop = onSnapshot(
      doc(db, "shop", "data"),
      (snap) => {
        // Offline, Firestore reports a document it hasn't loaded yet as missing. Taking that as "no saved
        // data" would show the defaults (and a closed shop as open), and the next save would store them.
        if (!snap.exists() && snap.metadata.fromCache) return;
        setShopDataRaw((snap.data() as Partial<ShopData> | undefined) ?? {});
      },
      (error) => console.error("[admin] shop data", error),
    );
    const offSourcing = onSnapshot(
      doc(db, "private", "sourcing"),
      (snap) => {
        sourcing = normalizeSourcing(snap.data());
        emit();
      },
      (error) => console.error("[admin] sourcing", error),
    );
    const offOrderSources = onSnapshot(
      query(collection(db, ORDER_SOURCES), orderBy("placedAt", "desc"), limit(500)),
      (snap) => {
        orderSources = Object.fromEntries(snap.docs.map((d) => [d.id, d.data() as OrderSources]));
        emit();
      },
      (error) => console.error("[admin] order sources", error),
    );
    return () => {
      offOrders();
      offShop();
      offSourcing();
      offOrderSources();
    };
  }, [enabled]);
}

/** Every order the admin can see, newest first. */
export function useAllOrders() {
  return useSyncExternalStore(subscribe, () => orders, () => empty);
}

export const useOrdersLoaded = () => useSyncExternalStore(subscribe, () => loaded, () => false);

/** Admin: move an order along. The customer's order and tracking pages pick it up. */
export async function updateOrderStatus(id: string, status: OrderStatus) {
  await patchOrder(id, { status });
}

/** Admin: record an order's payment by hand (e.g. a bKash transfer checked in the app). */
export async function updatePaymentStatus(id: string, paymentStatus: PaymentStatus) {
  await patchOrder(id, { paymentStatus });
}

async function patchOrder(id: string, patch: { status?: OrderStatus; paymentStatus?: PaymentStatus }) {
  const { ok, data } = await apiFetch(`/api/admin/orders/${encodeURIComponent(id)}`, { method: "PATCH", json: patch });
  if (!ok) throw new Error(apiError(data, "Couldn't update the order."));
}

/** Add an order that came in by phone, WhatsApp… `repeated`: it was already saved by an earlier try. */
export async function addManualOrder(input: ManualOrderInput) {
  const { ok, data } = await apiFetch("/api/admin/orders", { method: "POST", json: input });
  const { id, repeated } = data as { id?: string; repeated?: boolean };
  if (!ok || !id) throw new Error(apiError(data, "Couldn't save the order."));
  return { id, repeated: Boolean(repeated) };
}

/** Save changes to an order that was added by hand. */
export async function editManualOrder(id: string, input: ManualOrderEdit) {
  const { ok, data } = await apiFetch(`/api/admin/orders/${encodeURIComponent(id)}`, { method: "PUT", json: input });
  if (!ok) throw new Error(apiError(data, "Couldn't save the order."));
}

/** Delete an order that was added by hand. */
export async function deleteManualOrder(id: string) {
  const { ok, data } = await apiFetch(`/api/admin/orders/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!ok) throw new Error(apiError(data, "Couldn't delete the order."));
}

export const currentStatus = (order: Order, now?: number) => orderProgress(order, now);

// ---------- Where products are bought (admin only) ----------

/** The shop each product is bought from, by product slug. */
export const useSourcing = () => useSyncExternalStore(subscribe, () => sourcing, () => emptySourcing);

/** The shop copied onto each order line when the order was placed, by order id. */
export const useOrderSources = () => useSyncExternalStore(subscribe, () => orderSources, () => noSources);

/** Save (or clear, with null) the shop a product is bought from. */
export async function saveProductSource(slug: string, source: ProductSource | null, previousSlug?: string) {
  const before = sourcing;
  const products = { ...sourcing.products };
  if (previousSlug && previousSlug !== slug) delete products[previousSlug];
  if (source) products[slug] = source;
  else delete products[slug];
  sourcing = { products };
  emit();
  const { ok, data } = await apiFetch("/api/admin/sourcing", { method: "PUT", json: { slug, source, ...(previousSlug && previousSlug !== slug ? { previousSlug } : {}) } });
  if (!ok) {
    sourcing = before;
    emit();
    throw new Error(apiError(data, "Couldn't save the shop."));
  }
}
