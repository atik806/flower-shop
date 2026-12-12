import { revalidateTag } from "next/cache";
import { logAdmin } from "@/lib/audit.server";
import { adminDb } from "@/lib/firebase/admin";
import { json, requireAdmin } from "@/lib/firebase/server-auth";
import { sameOrigin } from "@/lib/security/guard";
import { SHOP_DOC, SHOP_TAG } from "@/lib/shop-data.server";
import { firstIssue, shopPatchSchema } from "@/lib/validation";

// Firestore documents are capped at 1 MiB.
const MAX_BYTES = 900_000;

/** Admin: save some top-level fields of the shop data (each field is replaced whole, after validation). */
export async function PUT(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireAdmin(request);
  if (error) return error;
  const body = (await request.json().catch(() => null)) as { patch?: unknown } | null;
  const parsed = shopPatchSchema.safeParse(body?.patch);
  if (!parsed.success) return json({ error: `Couldn't save: ${firstIssue(parsed.error)}` }, 400);
  const patch = parsed.data as Record<string, unknown>;
  const keys = Object.keys(patch).filter((key) => patch[key] !== undefined);
  if (keys.length === 0) return json({ error: "Nothing to save." }, 400);

  const ref = adminDb().doc(SHOP_DOC);
  const current = (await ref.get()).data() ?? {};
  const next = { ...current, ...Object.fromEntries(keys.map((key) => [key, patch[key]])) };
  if (Buffer.byteLength(JSON.stringify(next)) > MAX_BYTES) return json({ error: "The shop data is too large to save. Remove some photos or text." }, 413);

  await ref.set(Object.fromEntries(keys.map((key) => [key, patch[key]])), { mergeFields: keys });
  revalidateTag(SHOP_TAG, { expire: 0 });
  await logAdmin(request, caller, "shop.save", keys.join(", "), `Saved ${keys.join(", ")}`);
  return json({ ok: true });
}

/** Admin: reset every setting to the original values. */
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireAdmin(request);
  if (error) return error;
  await adminDb().doc(SHOP_DOC).set({});
  revalidateTag(SHOP_TAG, { expire: 0 });
  await logAdmin(request, caller, "shop.reset", "shop", "Reset every shop setting to the defaults");
  return json({ ok: true });
}
