import { logAdmin } from "@/lib/audit.server";
import { adminDb } from "@/lib/firebase/admin";
import { json, requireAdmin } from "@/lib/firebase/server-auth";
import { isDocId, SUBSCRIBERS } from "@/lib/messages";
import { sameOrigin } from "@/lib/security/guard";

/** Admin: take someone off the newsletter list (e.g. they asked to unsubscribe). */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireAdmin(request);
  if (error) return error;
  const id = (await params).id;
  if (!isDocId(id)) return json({ error: "Subscriber not found." }, 404);
  const ref = adminDb().collection(SUBSCRIBERS).doc(id);
  const email = ((await ref.get()).data()?.email as string | undefined) ?? id;
  await ref.delete();
  await logAdmin(request, caller, "subscriber.delete", email, "Removed from the newsletter");
  return json({ ok: true });
}
