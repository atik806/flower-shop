import { logAdmin } from "@/lib/audit.server";
import { adminDb } from "@/lib/firebase/admin";
import { json, requireAdmin, requireStaff } from "@/lib/firebase/server-auth";
import { isDocId, MESSAGES } from "@/lib/messages";
import { sameOrigin } from "@/lib/security/guard";
import { messagePatchSchema } from "@/lib/validation";

/** Staff: mark a contact message as done (or new again). */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireStaff(request);
  if (error) return error;
  const id = (await params).id;
  if (!isDocId(id)) return json({ error: "Message not found." }, 404);
  const parsed = messagePatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Nothing to change." }, 400);
  try {
    await adminDb().collection(MESSAGES).doc(id).update({ status: parsed.data.status });
  } catch {
    return json({ error: "Message not found." }, 404);
  }
  await logAdmin(request, caller, "message.update", id, parsed.data.status === "done" ? "Marked done" : "Marked new");
  return json({ ok: true });
}

/** Admin: delete a contact message. */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireAdmin(request);
  if (error) return error;
  const id = (await params).id;
  if (!isDocId(id)) return json({ error: "Message not found." }, 404);
  await adminDb().collection(MESSAGES).doc(id).delete();
  await logAdmin(request, caller, "message.delete", id, "Deleted");
  return json({ ok: true });
}
