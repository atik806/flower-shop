"use client";

// Optional customer sign-in (Google) and the admin's email/password sign-in.
// A signed-in customer's profile lives in users/{uid}: saved addresses, wishlist and reminders.

import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { createContext, useContext, useEffect, useState } from "react";
import { auth, db, googleProvider } from "@/lib/firebase/client";
import { apiError, apiFetch } from "@/lib/firebase/fetch";
import type { Recipient } from "@/lib/order-model";
import { remindersStore, toast, wishlistStore, type Reminder } from "@/lib/shop-state";

export type SavedAddress = Recipient & { id: string; label: string };

export type Profile = {
  name: string;
  email: string;
  phone: string;
  addresses: SavedAddress[];
  wishlist: string[];
  reminders: Reminder[];
  /** Welcome coupon given on first sign-in (set by the server). */
  welcomeCode?: string;
  welcomeChecked?: boolean;
};

type AuthState = {
  /** undefined while Firebase is still finding out. */
  user: User | null | undefined;
  isAdmin: boolean;
  profile: Profile | null;
};

const AuthContext = createContext<AuthState>({ user: undefined, isAdmin: false, profile: null });

export const useAuth = () => useContext(AuthContext);

export async function signInWithGoogle() {
  try {
    await signInWithPopup(auth, googleProvider);
    return true;
  } catch (error) {
    const code = (error as { code?: string }).code ?? "";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return false;
    if (code === "auth/popup-blocked") toast("Pop-up blocked", "Allow pop-ups for this site to sign in with Google.");
    else toast("Couldn't sign in", "Please try again.");
    return false;
  }
}

export async function signOut() {
  await firebaseSignOut(auth);
  // Shared devices: the account's lists stay in the account, not in this browser.
  wishlistStore.set([]);
  remindersStore.set([]);
}

export const googleUser = (user: User | null | undefined) => Boolean(user?.providerData.some((p) => p.providerId === GoogleAuthProvider.PROVIDER_ID));

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function mergeReminders(remote: Reminder[], local: Reminder[]) {
  const ids = new Set(remote.map((r) => r.id));
  return [...remote, ...local.filter((r) => !ids.has(r.id))];
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [isAdmin, setAdmin] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(
    () =>
      onAuthStateChanged(auth, async (next) => {
        setUser(next);
        setProfile(null);
        setAdmin(next ? (await next.getIdTokenResult()).claims.admin === true : false);
      }),
    [],
  );

  // Customer profile: create it on first sign-in, merge this browser's wishlist and reminders into
  // it, then keep the two in step.
  useEffect(() => {
    if (!user || !googleUser(user)) return;
    const ref = doc(db, "users", user.uid);
    let ready = false;
    let remote = { wishlist: [] as string[], reminders: [] as Reminder[] };

    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        const data = (snap.data() ?? {}) as Partial<Profile>;
        if (!ready) {
          ready = true;
          const wishlist = [...new Set([...(data.wishlist ?? []), ...wishlistStore.get()])];
          const reminders = mergeReminders(data.reminders ?? [], remindersStore.get());
          remote = { wishlist, reminders };
          wishlistStore.set(wishlist);
          remindersStore.set(reminders);
          if (!snap.exists()) {
            syncProfile({ name: user.displayName ?? "", wishlist, reminders });
          } else if (!same(wishlist, data.wishlist ?? []) || !same(reminders, data.reminders ?? [])) {
            syncProfile({ wishlist, reminders });
          }
          if (!data.welcomeChecked) void apiFetch("/api/account/welcome", { method: "POST" });
        } else {
          remote = { wishlist: data.wishlist ?? [], reminders: data.reminders ?? [] };
          if (!same(remote.wishlist, wishlistStore.get())) wishlistStore.set(remote.wishlist);
          if (!same(remote.reminders, remindersStore.get())) remindersStore.set(remote.reminders);
        }
        setProfile({
          name: data.name ?? user.displayName ?? "",
          email: data.email ?? user.email ?? "",
          phone: data.phone ?? "",
          addresses: data.addresses ?? [],
          wishlist: remote.wishlist,
          reminders: remote.reminders,
          welcomeCode: data.welcomeCode,
          welcomeChecked: data.welcomeChecked,
        });
      },
      (error) => console.error("[auth] profile", error),
    );

    const offWishlist = wishlistStore.subscribe(() => {
      const wishlist = wishlistStore.get();
      if (ready && !same(wishlist, remote.wishlist)) {
        remote = { ...remote, wishlist };
        syncProfile({ wishlist });
      }
    });
    const offReminders = remindersStore.subscribe(() => {
      const reminders = remindersStore.get();
      if (ready && !same(reminders, remote.reminders)) {
        remote = { ...remote, reminders };
        syncProfile({ reminders });
      }
    });
    return () => {
      unsubscribe();
      offWishlist();
      offReminders();
    };
  }, [user]);

  return <AuthContext.Provider value={{ user, isAdmin, profile }}>{children}</AuthContext.Provider>;
}

type ProfilePatch = Partial<Pick<Profile, "name" | "phone" | "addresses" | "wishlist" | "reminders">>;

/** Save part of the signed-in customer's profile (checked by the server; browsers can't write it directly). */
async function saveProfile(patch: ProfilePatch) {
  const { ok, data } = await apiFetch("/api/account/profile", { method: "PUT", json: patch });
  if (!ok) {
    console.error("[auth] save profile", data);
    throw new Error(apiError(data, "Couldn't save your details."));
  }
}

/** Background sync (wishlist, reminders): failures are logged, not shown. */
const syncProfile = (patch: ProfilePatch) => void saveProfile(patch).catch(() => {});

/** Save the signed-in customer's address book. */
export async function saveAddresses(_uid: string, addresses: SavedAddress[]) {
  await saveProfile({ addresses });
}

export async function saveProfileDetails(_uid: string, patch: Partial<Pick<Profile, "name" | "phone">>) {
  await saveProfile(patch);
}
