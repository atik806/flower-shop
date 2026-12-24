import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { callerFrom, json } from "@/lib/firebase/server-auth";
import { guard } from "@/lib/security/guard";
import { profilePatchSchema } from "@/lib/validation";

/**
 * Signed-in customers: save their profile (name, phone, saved addresses, wishlist, reminders).
 * Browsers can only read users/{uid}; every write comes through here and is checked field by field.
 */
export async function PUT(request: Request) {
  const blocked = await guard(request, "profile", [
    { limit: 60, windowSeconds: 60, local: true },
    { limit: 1000, windowSeconds: 24 * 60 * 60, local: true },
  ]);
  if (blocked) return blocked;
  const caller = await callerFrom(request);
  if (!caller) return json({ error: "Sign in first." }, 401);
  const parsed = profilePatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Some details are invalid." }, 400);

  const ref = adminDb().doc(`users/${caller.uid}`);
  const snap = await ref.get();
  await ref.set(
    {
      ...parsed.data,
      // The email always comes from the verified sign-in, never from the browser.
      ...(caller.email ? { email: caller.email } : {}),
      ...(snap.exists ? {} : { createdAt: FieldValue.serverTimestamp(), name: parsed.data.name ?? caller.name ?? "" }),
    },
    { merge: true },
  );
  return json({ ok: true });
}
