import { FieldValue } from "firebase-admin/firestore";
import { logAdmin } from "@/lib/audit.server";
import { adminDb } from "@/lib/firebase/admin";
import { json, requireAdmin } from "@/lib/firebase/server-auth";
import { sameOrigin } from "@/lib/security/guard";
import { SOURCING_DOC } from "@/lib/sourcing";
import { firstIssue, sourcingPatchSchema } from "@/lib/validation";

/**
 * Admin: set the shop a product is bought from. Stored in private/sourcing, which only the admin
 * can read, so customers never see where products come from.
 */
export async function PUT(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireAdmin(request);
  if (error) return error;
  const parsed = sourcingPatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: `Couldn't save the shop: ${firstIssue(parsed.error)}` }, 400);
  const { slug, previousSlug, source } = parsed.data;

  const clean = source
    ? { shop: source.shop, ...(source.phone ? { phone: source.phone } : {}), ...(source.note ? { note: source.note } : {}) }
    : null;
  const update: Record<string, unknown> = { [`products.${slug}`]: clean ?? FieldValue.delete() };
  if (previousSlug && previousSlug !== slug) update[`products.${previousSlug}`] = FieldValue.delete();

  const ref = adminDb().doc(SOURCING_DOC);
  // update() needs the document to exist; set() with merge creates it first.
  await ref.set({ products: {} }, { merge: true });
  await ref.update(update);
  await logAdmin(request, caller, "sourcing.save", slug, clean ? `Bought from ${clean.shop}` : "Shop cleared");
  return json({ ok: true });
}
