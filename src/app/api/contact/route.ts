import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { callerFrom, json } from "@/lib/firebase/server-auth";
import { MESSAGES } from "@/lib/messages";
import { guard } from "@/lib/security/guard";
import { contactSchema, firstIssue } from "@/lib/validation";

/** Contact page: save the customer's message for the admin's Messages page (server only, never public). */
export async function POST(request: Request) {
  const blocked = await guard(request, "contact", [
    { limit: 5, windowSeconds: 10 * 60 },
    { limit: 20, windowSeconds: 24 * 60 * 60 },
  ]);
  if (blocked) return blocked;
  const parsed = contactSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error).replace(/^\w+: /, "") }, 400);
  const { website, ...message } = parsed.data;
  // A bot filled in the hidden field: answer as if it worked, save nothing.
  if (website) return json({ ok: true });

  const caller = await callerFrom(request);
  await adminDb()
    .collection(MESSAGES)
    .add({
      ...message,
      status: "new",
      at: FieldValue.serverTimestamp(),
      atIso: new Date().toISOString(),
      ...(caller ? { uid: caller.uid } : {}),
    });
  return json({ ok: true });
}
