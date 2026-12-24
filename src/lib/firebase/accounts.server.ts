import "server-only";
import { adminAccessToken } from "@/lib/firebase/admin";

// Firebase Authentication accounts, through its REST API. (firebase-admin/auth can't load on
// Vercel's runtime, see server-auth.ts.)

type Account = { uid: string; email: string; emailVerified: boolean };

class AccountError extends Error {}

async function call(method: string, body: Record<string, unknown>) {
  const { token, projectId } = await adminAccessToken();
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts${method}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) throw new AccountError((data.error as { message?: string } | undefined)?.message ?? `HTTP ${response.status}`);
  return data;
}

export async function findAccount(email: string): Promise<Account | null> {
  const data = await call(":lookup", { email: [email] });
  const user = (data.users as { localId: string; email?: string; emailVerified?: boolean }[] | undefined)?.[0];
  return user ? { uid: user.localId, email: user.email ?? email, emailVerified: user.emailVerified === true } : null;
}

/** A new account with no password: they choose one with a link from passwordLink(). */
export async function createAccount(email: string, displayName: string) {
  const data = await call("", { email, displayName, emailVerified: true });
  return data.localId as string;
}

export async function deleteAccount(uid: string) {
  await call(":delete", { localId: uid });
}

/** A one-time link that lets this person choose a password, then sends them on to `continueUrl`. */
export async function passwordLink(email: string, continueUrl: string) {
  const request = { requestType: "PASSWORD_RESET", email, returnOobLink: true };
  const data = await call(":sendOobCode", { ...request, continueUrl }).catch((error) => {
    // The site isn't on Firebase's authorized-domains list: the link still works without the way back.
    if (error instanceof AccountError && /DOMAIN|CONTINUE_URI/.test(error.message)) return call(":sendOobCode", request);
    throw error;
  });
  return data.oobLink as string;
}
