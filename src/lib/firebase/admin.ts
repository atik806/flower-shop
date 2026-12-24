import "server-only";
import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

/** Server-side Firebase. FIREBASE_SERVICE_ACCOUNT holds the service-account JSON, base64-encoded. */
function app(): App {
  if (getApps().length) return getApp();
  const encoded = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!encoded) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set");
  const account = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
  return initializeApp({ credential: cert(account), projectId: account.project_id });
}

/** An access token for Google's REST APIs, as the service account. */
export async function adminAccessToken() {
  const { credential, projectId } = app().options;
  if (!credential || !projectId) throw new Error("Firebase has no service account");
  return { token: (await credential.getAccessToken()).access_token, projectId };
}

export const hasAdminCredentials = () => Boolean(process.env.FIREBASE_SERVICE_ACCOUNT);
// Route handlers and pages are bundled separately but share one Firebase app, so the
// Firestore settings are applied once per process (tracked on globalThis).
const shared = globalThis as typeof globalThis & { __phoolghorDb?: Firestore };
export const adminDb = () => {
  if (!shared.__phoolghorDb) {
    const db = getFirestore(app());
    try {
      db.settings({ ignoreUndefinedProperties: true });
    } catch {
      // Already configured by another bundle.
    }
    shared.__phoolghorDb = db;
  }
  return shared.__phoolghorDb;
};
