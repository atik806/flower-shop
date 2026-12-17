import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { json } from "@/lib/firebase/server-auth";
import { SUBSCRIBERS } from "@/lib/messages";
import { guard } from "@/lib/security/guard";
import { newsletterSchema } from "@/lib/validation";

/** Newsletter sign-up. One document per email (its hash is the id), so signing up twice changes nothing. */
export async function POST(request: Request) {
  const blocked = await guard(request, "newsletter", [
    { limit: 5, windowSeconds: 10 * 60 },
    { limit: 20, windowSeconds: 24 * 60 * 60 },
  ]);
  if (blocked) return blocked;
  const parsed = newsletterSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Please enter a valid email address." }, 400);
  const { email, website } = parsed.data;
  if (website) return json({ ok: true });

  const id = createHash("sha256").update(email).digest("hex").slice(0, 40);
  const ref = adminDb().collection(SUBSCRIBERS).doc(id);
  // The same answer whether or not the email was already on the list (no way to test who subscribed).
  await ref.create({ email, at: FieldValue.serverTimestamp(), atIso: new Date().toISOString() }).catch((error: { code?: number }) => {
    if (error.code !== 6) throw error; // 6 = ALREADY_EXISTS
  });
  return json({ ok: true });
}
