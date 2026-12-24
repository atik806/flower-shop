import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { isMemberRole, isUid, TEAM, type TeamMember } from "@/lib/team";

/** Someone the owner added, or null. (The owner's own admins/ document has no role, so it never matches.) */
export async function findMember(uid: string) {
  if (!isUid(uid)) return null;
  const ref = adminDb().collection(TEAM).doc(uid);
  const data = (await ref.get()).data() as Partial<TeamMember> | undefined;
  if (!data || !isMemberRole(data.role)) return null;
  return { ref, uid, role: data.role, email: data.email ?? "", name: data.name ?? "" };
}
