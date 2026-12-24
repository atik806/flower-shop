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
  return [h > 0 && `${h} hr`, (m > 0 || h === 0) && `${m} min`].filter(Boolean).join(" ");
}

/**
 * After today's cut-off, turns delivery promises for today into tomorrow ("delivered today", "Send today").
 * Only those phrases change, so other wording the admin writes ("Order today") is left alone.
 */
export const promiseForTomorrow = (text: string) => text.replace(/\b(deliver(?:ed|y)?|arrives?|send) today\b/gi, "$1 tomorrow");

/** "Order by 2 pm for delivery today · 3 hr 12 min left" with a ticking number. */
export function CutoffNotice() {
  const minutes = useCutoffMinutes();
  const { delivery } = useShopData();
  const cutoff = formatClock(delivery.cutoffMinutes);
  if (minutes === null) return <span>Same-day delivery in Dhaka when you order by {cutoff}</span>;
  if (minutes === 0) return <span>Order now for delivery tomorrow</span>;
  return (
    <span>
      Order by {cutoff} for delivery today ·{" "}
      <span key={minutes} className="animate-tick inline-block font-bold text-on-bark-accent">
        {formatCountdown(minutes)} left
      </span>
    </span>
  );
}
