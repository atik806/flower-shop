"use client";

import { useSyncExternalStore } from "react";
import { dhakaNow, formatClock } from "@/lib/delivery";
import { useShopData } from "@/lib/shop-data";

// Shared ticker: the current minute of the day in Dhaka, refreshed every 30 s.
let snapshot = -1;
const listeners = new Set<() => void>();
let timer: number | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (timer === undefined) {
    timer = window.setInterval(() => {
      snapshot = dhakaNow().minutes;
      listeners.forEach((fn) => fn());
    }, 30_000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}

const read = () => (snapshot < 0 ? (snapshot = dhakaNow().minutes) : snapshot);

/** Minutes until today's same-day cut-off (0 when closed), or null during server render / hydration. */
export function useCutoffMinutes() {
  const now = useSyncExternalStore(subscribe, read, () => null);
  const { delivery } = useShopData();
  return now === null ? null : Math.max(0, delivery.cutoffMinutes - now);
}

export function formatCountdown(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
}

/** "Order within 3h 12m for same-day delivery" with a ticking number. */
export function CutoffNotice({ compact = false }: { compact?: boolean }) {
  const minutes = useCutoffMinutes();
  const { delivery } = useShopData();
  const midnight = delivery.slots.some((slot) => slot.id === "midnight" && slot.enabled);
  if (minutes === null) return <span>Same-day delivery in Dhaka when you order by {formatClock(delivery.cutoffMinutes)}</span>;
  if (minutes === 0) return <span>Order now for delivery from tomorrow morning{compact || !midnight ? "" : " · midnight slots available"}</span>;
  return (
    <span>
      Order within{" "}
      <span key={minutes} className="animate-tick inline-block font-bold text-on-bark-accent">
        {formatCountdown(minutes)}
      </span>{" "}
      for same-day delivery
    </span>
  );
}
