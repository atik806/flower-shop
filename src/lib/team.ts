// Who may open the shop admin. Plain module: shared by the API and the admin pages.
//
// The owner is the account with the `admin` custom claim (scripts/seed.mjs). Everyone the owner adds
// has a document admins/{uid} with a role. That document is read on every request (and by
// firestore.rules), so changing a role or removing someone works at once.

export const TEAM = "admins";

/** An admin session lasts at most this long after signing in (also in firestore.rules). */
export const ADMIN_SESSION_SECONDS = 7 * 24 * 60 * 60;

export const memberRoles = ["admin", "staff"] as const;
/** What the owner can give someone. */
export type MemberRole = (typeof memberRoles)[number];
export type TeamRole = "owner" | MemberRole;

export type TeamMember = {
  uid: string;
  name: string;
  email: string;
  role: MemberRole;
  addedAt: string;
  addedBy: string;
};

export const roleInfo: Record<TeamRole, { label: string; text: string }> = {
  owner: { label: "Owner", text: "Everything, including adding and removing people." },
  admin: { label: "Admin", text: "Runs the whole shop: orders, products, offers, coupons, payments and pages. Can't add or remove people." },
  staff: { label: "Staff", text: "Orders (status, payments, where to buy) and customer messages only. Can't change the shop." },
};

const rank: Record<TeamRole, number> = { staff: 1, admin: 2, owner: 3 };

/** Does this role include everything `needed` can do? */
export const roleAtLeast = (role: TeamRole | null | undefined, needed: TeamRole) => Boolean(role) && rank[role!] >= rank[needed];

export const isMemberRole = (value: unknown): value is MemberRole => memberRoles.includes(value as MemberRole);

/** Firebase account ids. */
export const isUid = (value: string) => /^[A-Za-z0-9]{6,128}$/.test(value);
