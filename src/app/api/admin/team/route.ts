import { logAdmin } from "@/lib/audit.server";
import { createAccount, deleteAccount, findAccount, passwordLink } from "@/lib/firebase/accounts.server";
import { adminDb } from "@/lib/firebase/admin";
import { json, requireOwner } from "@/lib/firebase/server-auth";
import { sameOrigin } from "@/lib/security/guard";
import { siteUrl } from "@/lib/site-url";
import { roleInfo, TEAM } from "@/lib/team";
import { teamAddSchema } from "@/lib/validation";

/**
 * Owner: give someone access to the admin. Answers with a one-time link for them to choose a
 * password; nobody else ever sees or sets it.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const { caller, error } = await requireOwner(request);
  if (error) return error;
  const parsed = teamAddSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? "Check the details." }, 400);
  const { name, email, role } = parsed.data;
  if (email === caller.email?.toLowerCase()) return json({ error: "That's your own account. You already have full access." }, 409);

  const db = adminDb();
  let uid: string;
  try {
    let account = await findAccount(email);
    if (account && (await db.collection(TEAM).doc(account.uid).get()).exists) {
      return json({ error: "This person is already on the team." }, 409);
    }
    // The shop's customers sign in with Google, which confirms their email. An unconfirmed account
    // may have been made by somebody else, who knows its password: never give that one access.
    if (account && !account.emailVerified) {
      await deleteAccount(account.uid);
      account = null;
    }
    uid = account?.uid ?? (await createAccount(email, name));
    await db.collection(TEAM).doc(uid).create({ name, email, role, addedAt: new Date().toISOString(), addedBy: caller.email ?? "" });
  } catch (cause) {
    console.error("[team] add", cause);
    return json({ error: "Couldn't add this person. Please try again." }, 502);
  }
  await logAdmin(request, caller, "team.add", email, `Added ${name} as ${roleInfo[role].label}`);

  const link = await passwordLink(email, `${siteUrl}/admin`).catch((cause) => {
    console.error("[team] link", cause);
    return "";
  });
  return json({ ok: true, uid, link });
}
