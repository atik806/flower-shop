"use client";

import { doc, onSnapshot } from "firebase/firestore";
import type { User } from "firebase/auth";
import { createContext, useContext, useEffect, useState } from "react";
import { db } from "@/lib/firebase/client";
import { isMemberRole, roleAtLeast, TEAM, type TeamRole } from "@/lib/team";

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
      const owner = await user.getIdTokenResult().then((token) => token.claims.admin === true, () => false);
      if (stopped) return;
      if (owner) return setFound({ uid, role: "owner" });
      unsubscribe = onSnapshot(
        doc(db, TEAM, uid),
        (snap) => {
          const role = snap.data()?.role;
          setFound({ uid, role: isMemberRole(role) ? role : null });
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
