"use client";

import { useEffect } from "react";
import { addDays, dhakaNow } from "@/lib/delivery";
import { getShopData } from "@/lib/shop-data";
import { demoOrdersStore, linePrice, orderProgress, ordersStore, type Order, type OrderStatus } from "@/lib/shop-state";
import { createStore } from "@/lib/store";

export const ADMIN_PASSCODE = "phoolghor-admin"; // Demo only: real sign-in comes with the database.
export const adminSessionStore = createStore<boolean>("phoolghor-admin-session", false);

type Sample = { slug: string; size: "classic" | "deluxe" | "grand"; addons: string[]; sender: string; recipient: string; area: string; payment: Order["payment"]; minutesAgo: number; slot: string };

const samples: Sample[] = [
  { slug: "crimson-promise", size: "deluxe", addons: ["chocolates"], sender: "Maya Rahman", recipient: "Nusrat Jahan", area: "Gulshan", payment: "bkash", minutesAgo: 35, slot: "late-afternoon" },
  { slug: "birthday-roses-cake", size: "classic", addons: ["balloons"], sender: "Arif Hossain", recipient: "Tania Akter", area: "Dhanmondi", payment: "nagad", minutesAgo: 95, slot: "evening" },
  { slug: "white-orchid-plant", size: "classic", addons: [], sender: "Oliver Chen", recipient: "Sara Ahmed", area: "Banani", payment: "card", minutesAgo: 240, slot: "afternoon" },
  { slug: "blush-and-crimson", size: "grand", addons: ["teddy"], sender: "Rafiq Islam", recipient: "Mithila Khan", area: "Uttara", payment: "cod", minutesAgo: 400, slot: "midnight" },
  { slug: "sunshine-bouquet", size: "deluxe", addons: [], sender: "Farhana Yasmin", recipient: "Rokeya Begum", area: "Mirpur", payment: "bkash", minutesAgo: 1500, slot: "morning" },
  { slug: "stargazer-lilies", size: "classic", addons: ["vase"], sender: "Tanvir Ahmed", recipient: "Shirin Akhter", area: "Bashundhara R/A", payment: "card", minutesAgo: 2900, slot: "afternoon" },
  { slug: "anniversary-cake-roses", size: "deluxe", addons: [], sender: "Imran Kabir", recipient: "Lamia Chowdhury", area: "Mohammadpur", payment: "nagad", minutesAgo: 4300, slot: "evening" },
  { slug: "peace-lily", size: "classic", addons: [], sender: "Sabrina Hoque", recipient: "Nazmul Haque", area: "Savar", payment: "bkash", minutesAgo: 5800, slot: "late-afternoon" },
];

function buildDemoOrders(now = Date.now()): Order[] {
  const data = getShopData();
  return samples.map((sample, index) => {
    const placed = new Date(now - sample.minutesAgo * 60_000);
    const line = {
      id: `demo-${index}`,
      slug: sample.slug,
      sizeId: sample.size,
      addons: sample.addons,
      message: index % 2 ? "Thinking of you and sending love." : "Happy birthday! Wishing you the most beautiful year.",
      qty: 1,
    };
    const subtotal = linePrice(line, data);
    const zone = data.delivery.zones.find((z) => z.areas.includes(sample.area)) ?? data.delivery.zones[0];
    const fee = zone.freeOver && subtotal >= data.delivery.freeThreshold ? 0 : zone.fee;
    const surcharge = data.delivery.slots.find((s) => s.id === sample.slot)?.surcharge ?? 0;
    const placedDay = dhakaNow(placed).date;
    const status: OrderStatus = sample.minutesAgo > 1000 ? 3 : sample.minutesAgo > 300 ? 2 : sample.minutesAgo > 60 ? 1 : 0;
    return {
      id: `PG-${240000 + index * 7919}`,
      placedAt: placed.toISOString(),
      lines: [line],
      delivery: { date: sample.minutesAgo > 120 ? placedDay : addDays(placedDay, 1), slot: sample.slot },
      sender: { name: sample.sender, phone: `017110${String(index * 1373).padStart(5, "0")}`, email: `${sample.sender.split(" ")[0].toLowerCase()}@example.com`, anonymous: index === 3 },
      recipient: { name: sample.recipient, phone: `018120${String(index * 2111).padStart(5, "0")}`, area: sample.area, address: `House ${index + 4}, Road ${index * 2 + 3}`, landmark: "" },
      payment: sample.payment,
      subtotal,
      deliveryFee: fee,
      surcharge,
      total: subtotal + fee + surcharge,
      status,
      demo: true,
    };
  });
}

/** Seeds the sample orders once (kept separate from orders placed in this browser). */
export function useEnsureDemoOrders() {
  useEffect(() => {
    if (demoOrdersStore.get() === null) demoOrdersStore.set(buildDemoOrders());
  }, []);
}

export const resetDemoOrders = () => demoOrdersStore.set(buildDemoOrders());

/** Every order the admin can see: placed in this browser first, then the samples. Newest first. */
export function useAllOrders() {
  const own = ordersStore.use();
  const demo = demoOrdersStore.use() ?? [];
  return [...own, ...demo].sort((a, b) => b.placedAt.localeCompare(a.placedAt));
}

export const currentStatus = (order: Order, now?: number) => orderProgress(order, now);
