import { logAdmin } from "@/lib/audit.server";
import { json, requireOwner } from "@/lib/firebase/server-auth";
import { sameOrigin } from "@/lib/security/guard";
import { roleInfo } from "@/lib/team";
import { findMember } from "@/lib/team.server";
import { teamRoleSchema } from "@/lib/validation";

type Context = { params: Promise<{ uid: string }> };

/** Owner: change what someone can do. */
export async function PATCH(request: Request, { params }: Context) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireOwner(request);
  if (error) return error;
  const parsed = teamRoleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Choose Admin or Staff." }, 400);
  const member = await findMember((await params).uid);
  if (!member) return json({ error: "This person isn't on the team." }, 404);
  await member.ref.update({ role: parsed.data.role });
  await logAdmin(request, caller, "team.role", member.email, `${roleInfo[member.role].label} → ${roleInfo[parsed.data.role].label}`);
  return json({ ok: true });
}

/** Owner: take away someone's access. Their account stays (they may also be a customer). */
export async function DELETE(request: Request, { params }: Context) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireOwner(request);
  if (error) return error;
  const member = await findMember((await params).uid);
  if (!member) return json({ error: "This person isn't on the team." }, 404);
  await member.ref.delete();
  await logAdmin(request, caller, "team.remove", member.email, `Removed ${member.name} (${roleInfo[member.role].label})`);
  return json({ ok: true });
}
