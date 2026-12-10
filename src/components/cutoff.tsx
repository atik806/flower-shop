"use client";

import { useSyncExternalStore } from "react";
import { minutesToCutoff } from "@/lib/delivery";

let snapshot = -1;
const listeners = new Set<() => void>();
let timer: number | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (timer === undefined) {
    timer = window.setInterval(() => {
      snapshot = minutesToCutoff();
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

const read = () => (snapshot < 0 ? (snapshot = minutesToCutoff()) : snapshot);

/** Minutes until today's same-day cut-off, or null during server render / hydration. */
export function useCutoffMinutes() {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function formatCountdown(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
}

/** "Order within 3h 12m for same-day delivery" with a ticking number. */
export function CutoffNotice({ compact = false }: { compact?: boolean }) {
  const minutes = useCutoffMinutes();
  if (minutes === null) return <span>Same-day delivery in Dhaka when you order by 2 pm</span>;
  if (minutes === 0) return <span>Order now for delivery from tomorrow morning{compact ? "" : " · midnight slots available"}</span>;
  return (
    <span>
      Order within{" "}
      <span key={minutes} className="animate-tick inline-block font-bold text-[#f6c9d1]">
        {formatCountdown(minutes)}
      </span>{" "}
      for same-day delivery
    </span>
  );
}
