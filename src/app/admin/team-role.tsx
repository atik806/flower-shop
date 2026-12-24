"use client";

import { doc, onSnapshot } from "firebase/firestore";
import type { User } from "firebase/auth";
import { createContext, useContext, useEffect, useState } from "react";
import { db } from "@/lib/firebase/client";
import { signOut } from "@/lib/auth";
import { ADMIN_SESSION_SECONDS, isMemberRole, roleAtLeast, TEAM, type TeamRole } from "@/lib/team";

const RoleContext = createContext<TeamRole>("staff");
export const RoleProvider = RoleContext.Provider;

export const useRole = () => useContext(RoleContext);

/** Can the signed-in person do what this role can? (The server and Firestore rules check it too.) */
export const useCan = (needed: TeamRole) => roleAtLeast(useContext(RoleContext), needed);

/** The user's role, followed live. undefined while finding out, null when they have no access. */
export function useTeamRole(user: User | null | undefined): TeamRole | null | undefined {
  const [found, setFound] = useState<{ uid: string; role: TeamRole | null } | null>(null);
  useEffect(() => {
    if (!user) return;
    const uid = user.uid;
    let stopped = false;
    let unsubscribe = () => {};
    void (async () => {
      const token = await user.getIdTokenResult().catch(() => null);
      if (stopped) return;
      // The server and the database refuse the team after a week: ask them to sign in again.
      const expired = token ? Date.now() - new Date(token.authTime).getTime() > ADMIN_SESSION_SECONDS * 1000 : false;
      const found = (role: TeamRole | null) => (role && expired ? void signOut() : setFound({ uid, role }));
      if (token?.claims.admin === true) return found("owner");
      unsubscribe = onSnapshot(
        doc(db, TEAM, uid),
        (snap) => {
          const role = snap.data()?.role;
          found(isMemberRole(role) ? role : null);
        },
        (error) => {
          console.error("[admin] role", error);
          setFound({ uid, role: null });
        },
      );
    })();
    return () => {
      stopped = true;
      unsubscribe();
    };
  }, [user]);
  if (!user) return undefined;
  return found?.uid === user.uid ? found.role : undefined;
}
