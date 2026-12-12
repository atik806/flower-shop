"use client";

import { collection, doc, limit, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore";
import { useEffect, useSyncExternalStore } from "react";
import { db } from "@/lib/firebase/client";
import { setShopDataRaw, type ShopData } from "@/lib/shop-data";
import { orderProgress, type Order, type OrderStatus } from "@/lib/shop-state";

// ---------- Live orders (newest first) ----------

let orders: Order[] = [];
let loaded = false;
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
      (snap) => setShopDataRaw((snap.data() as Partial<ShopData> | undefined) ?? {}),
      (error) => console.error("[admin] shop data", error),
    );
    return () => {
      offOrders();
      offShop();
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
  await updateDoc(doc(db, "orders", id), { status });
}

export const currentStatus = (order: Order, now?: number) => orderProgress(order, now);
