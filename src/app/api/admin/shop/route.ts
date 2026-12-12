import { revalidateTag } from "next/cache";
import { adminDb } from "@/lib/firebase/admin";
import { callerFrom, json } from "@/lib/firebase/server-auth";
import { SHOP_DOC, SHOP_TAG } from "@/lib/shop-data.server";
import type { ShopData } from "@/lib/shop-model";

const fields: (keyof ShopData)[] = ["sections", "occasions", "payments", "products", "addons", "delivery", "content", "site", "reviews", "offers"];
// Firestore documents are capped at 1 MiB.
const MAX_BYTES = 900_000;

/** Admin: save some top-level fields of the shop data (each field is replaced whole). */
export async function PUT(request: Request) {
  const caller = await callerFrom(request);
  if (!caller?.admin) return json({ error: "Sign in as the admin to save changes." }, 403);
  const body = (await request.json().catch(() => null)) as { patch?: Partial<ShopData> } | null;
  const patch = body?.patch;
  if (!patch || typeof patch !== "object") return json({ error: "Nothing to save." }, 400);
  const keys = Object.keys(patch).filter((key): key is keyof ShopData => fields.includes(key as keyof ShopData));
  if (keys.length === 0) return json({ error: "Nothing to save." }, 400);

  const ref = adminDb().doc(SHOP_DOC);
  const current = (await ref.get()).data() ?? {};
  const next = { ...current, ...Object.fromEntries(keys.map((key) => [key, patch[key]])) };
  if (Buffer.byteLength(JSON.stringify(next)) > MAX_BYTES) return json({ error: "The shop data is too large to save. Remove some photos or text." }, 413);

  await ref.set(Object.fromEntries(keys.map((key) => [key, patch[key]])), { mergeFields: keys });
  revalidateTag(SHOP_TAG, { expire: 0 });
  return json({ ok: true });
}

/** Admin: reset every setting to the original values. */
export async function DELETE(request: Request) {
  const caller = await callerFrom(request);
  if (!caller?.admin) return json({ error: "Sign in as the admin to reset the shop." }, 403);
  await adminDb().doc(SHOP_DOC).set({});
  revalidateTag(SHOP_TAG, { expire: 0 });
  return json({ ok: true });
}
