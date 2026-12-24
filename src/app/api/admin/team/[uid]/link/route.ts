import { logAdmin } from "@/lib/audit.server";
import { passwordLink } from "@/lib/firebase/accounts.server";
import { json, requireOwner } from "@/lib/firebase/server-auth";
import { sameOrigin } from "@/lib/security/guard";
import { siteUrl } from "@/lib/site-url";
import { findMember } from "@/lib/team.server";

/** Owner: a fresh link for a team member to choose a (new) password. */
export async function POST(request: Request, { params }: { params: Promise<{ uid: string }> }) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireOwner(request);
  if (error) return error;
  const member = await findMember((await params).uid);
  if (!member) return json({ error: "This person isn't on the team." }, 404);
  try {
    const link = await passwordLink(member.email, `${siteUrl}/admin`);
    await logAdmin(request, caller, "team.link", member.email, "Made a new password link");
    return json({ ok: true, link });
  } catch (cause) {
    console.error("[team] link", cause);
    return json({ error: "Couldn't make the link. Please try again." }, 502);
  }
}
