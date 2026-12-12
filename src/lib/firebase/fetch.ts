"use client";

import { getToken } from "firebase/app-check";
import { appCheck, auth } from "./client";

/**
 * fetch() to our API with the signed-in user's ID token attached (if any) and the App Check
 * token (if App Check is set up). `orderKey` proves this browser placed a guest order.
 */
export async function apiFetch(path: string, init: RequestInit & { json?: unknown; orderKey?: string } = {}) {
  const { json, orderKey, ...rest } = init;
  const headers = new Headers(rest.headers);
  const user = auth.currentUser;
  if (user) headers.set("Authorization", `Bearer ${await user.getIdToken()}`);
  if (appCheck) {
    const token = await getToken(appCheck).then((result) => result.token).catch(() => "");
    if (token) headers.set("X-Firebase-AppCheck", token);
  }
  if (orderKey) headers.set("X-Order-Key", orderKey);
  let body = rest.body;
  if (json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(json);
  }
  const response = await fetch(path, { ...rest, headers, body });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}

/** The error message an API call sent back, or a fallback. */
export const apiError = (data: unknown, fallback = "Please try again.") => ((data as { error?: unknown })?.error as string | undefined) || fallback;
