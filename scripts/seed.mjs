// One-time setup for a Phool Ghor Firebase project:
//   node scripts/seed.mjs                 create the admin account + a sample welcome coupon
//   node scripts/seed.mjs --reset-password give the admin a new password
// Reads FIREBASE_SERVICE_ACCOUNT and ADMIN_SEED_EMAIL from .env.local. The admin password is
// written to admin-credentials.local.txt (gitignored) and never printed.

import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

const env = Object.fromEntries(
  (existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => [line.slice(0, line.indexOf("=")).trim(), line.slice(line.indexOf("=") + 1).trim()]),
);
const get = (key) => process.env[key] ?? env[key];
const encoded = get("FIREBASE_SERVICE_ACCOUNT");
const email = get("ADMIN_SEED_EMAIL");
if (!encoded || !email) {
  console.error("Set FIREBASE_SERVICE_ACCOUNT and ADMIN_SEED_EMAIL in .env.local first.");
  process.exit(1);
}

const account = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
initializeApp({ credential: cert(account), projectId: account.project_id });
const auth = getAuth();
const db = getFirestore();
const resetPassword = process.argv.includes("--reset-password");

// A readable strong password: 4 groups of 5 from an unambiguous alphabet (~100 bits).
const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const password = Array.from({ length: 4 }, () => Array.from(randomBytes(5), (b) => alphabet[b % alphabet.length]).join("")).join("-");

let user = await auth.getUserByEmail(email).catch(() => null);
let wrotePassword = false;
if (!user) {
  user = await auth.createUser({ email, password, emailVerified: true, displayName: "Phool Ghor admin" });
  wrotePassword = true;
  console.log(`Created admin account ${email}`);
} else if (resetPassword) {
  await auth.updateUser(user.uid, { password });
  wrotePassword = true;
  console.log(`Gave ${email} a new password`);
} else {
  console.log(`Admin account ${email} already exists (password unchanged; use --reset-password to change it)`);
}
await auth.setCustomUserClaims(user.uid, { ...(user.customClaims ?? {}), admin: true });
await db.doc(`admins/${user.uid}`).set({ email, updatedAt: FieldValue.serverTimestamp() }, { merge: true });

if (wrotePassword) {
  writeFileSync(
    "admin-credentials.local.txt",
    `Phool Ghor admin sign-in (/admin)\nEmail: ${email}\nPassword: ${password}\n\nChange it any time with "Forgot password" on the admin sign-in page.\nDelete this file once the password is in your password manager.\n`,
  );
  console.log("Password saved to admin-credentials.local.txt");
}

const welcomeRef = db.doc("coupons/WELCOME10");
if (!(await welcomeRef.get()).exists) {
  await welcomeRef.set({
    code: "WELCOME10",
    description: "10% off your first order as a member",
    kind: "percent",
    value: 10,
    maxDiscount: 500,
    minSubtotal: 0,
    scope: "all",
    types: [],
    products: [],
    startDate: "",
    endDate: "",
    enabled: true,
    signedInOnly: true,
    inWallet: false,
    welcome: true,
    perUserLimit: 1,
    totalLimit: 0,
    usedCount: 0,
    createdAt: new Date().toISOString(),
  });
  console.log("Created welcome coupon WELCOME10");
}
console.log("Done.");
