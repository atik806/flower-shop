"use client";

import { auth } from "./client";

/** fetch() to our API with the signed-in user's ID token attached (if any). */
export async function apiFetch(path: string, init: RequestInit & { json?: unknown } = {}) {
  const headers = new Headers(init.headers);
  const user = auth.currentUser;
  if (user) headers.set("Authorization", `Bearer ${await user.getIdToken()}`);
  let body = init.body;
  if (init.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(init.json);
  }
  const response = await fetch(path, { ...init, headers, body });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}
