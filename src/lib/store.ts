"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny localStorage-backed store. Server render and hydration use `initial`; the saved value is
 * read right after hydration (same pattern as theme-toggle), so there is never a hydration mismatch.
 * Changes sync across tabs through the `storage` event.
 */
export function createStore<T>(key: string, initial: T, persist = true) {
  let cache: { raw: string | null; value: T } | null = null;
  const listeners = new Set<() => void>();
  let memory = initial;

  const read = (): T => {
    if (!persist || typeof window === "undefined") return memory;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {}
    if (cache && cache.raw === raw) return cache.value;
    let value = initial;
    if (raw) {
      try {
        value = JSON.parse(raw) as T;
      } catch {}
    }
    cache = { raw, value };
    return value;
  };

  const emit = () => listeners.forEach((listener) => listener());

  /** Returns false when the browser refused to save (storage full). */
  const set = (next: T | ((current: T) => T)) => {
    const value = typeof next === "function" ? (next as (current: T) => T)(read()) : next;
    if (!persist) {
      memory = value;
    } else {
      const raw = JSON.stringify(value);
      try {
        window.localStorage.setItem(key, raw);
      } catch {
        return false;
      }
      cache = { raw, value };
    }
    emit();
    return true;
  };

  /** Forget the saved value and go back to `initial`. */
  const reset = () => {
    if (persist) {
      try {
        window.localStorage.removeItem(key);
      } catch {}
      cache = null;
    } else memory = initial;
    emit();
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) emit();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  const useValue = () => useSyncExternalStore(subscribe, read, () => initial);

  return { get: read, set, reset, subscribe, use: useValue };
}

const hydrationStore = { subscribe: () => () => {}, client: () => true, server: () => false };

/** False during server render and hydration, true afterwards. */
export function useHydrated() {
  return useSyncExternalStore(hydrationStore.subscribe, hydrationStore.client, hydrationStore.server);
}
