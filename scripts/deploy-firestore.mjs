// Publish firestore.rules and create the indexes in firestore.indexes.json, using the
// service account in .env.local (no Firebase CLI login needed).
//   node scripts/deploy-firestore.mjs

import { existsSync, readFileSync } from "node:fs";
import { cert, initializeApp } from "firebase-admin/app";
import { getSecurityRules } from "firebase-admin/security-rules";

const env = Object.fromEntries(
  (existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => [line.slice(0, line.indexOf("=")).trim(), line.slice(line.indexOf("=") + 1).trim()]),
);
const encoded = process.env.FIREBASE_SERVICE_ACCOUNT ?? env.FIREBASE_SERVICE_ACCOUNT;
if (!encoded) {
  console.error("Set FIREBASE_SERVICE_ACCOUNT in .env.local first.");
  process.exit(1);
}
const account = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
const credential = cert(account);
initializeApp({ credential, projectId: account.project_id });

const ruleset = await getSecurityRules().releaseFirestoreRulesetFromSource(readFileSync("firestore.rules", "utf8"));
console.log(`Rules published (${ruleset.name})`);

const { access_token: token } = await credential.getAccessToken();
const base = `https://firestore.googleapis.com/v1/projects/${account.project_id}/databases/(default)/collectionGroups`;
const { indexes } = JSON.parse(readFileSync("firestore.indexes.json", "utf8"));
for (const index of indexes) {
  const body = { queryScope: index.queryScope, fields: index.fields.map((f) => ({ fieldPath: f.fieldPath, order: f.order })) };
  const response = await fetch(`${base}/${index.collectionGroup}/indexes`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const label = `${index.collectionGroup}(${index.fields.map((f) => `${f.fieldPath} ${f.order.toLowerCase()}`).join(", ")})`;
  if (response.ok) console.log(`Index ${label}: building`);
  else if (response.status === 409) console.log(`Index ${label}: already exists`);
  else console.log(`Index ${label}: could not create it (${response.status}). Create it in the Firebase console: Firestore > Indexes.`);
}

// Rate-limit counters delete themselves: a TTL policy on rateLimits.expiresAt.
{
  const field = `${base}/rateLimits/fields/expiresAt?updateMask=ttlConfig`;
  const response = await fetch(field, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ttlConfig: {} }),
  });
  if (response.ok) console.log("TTL policy rateLimits.expiresAt: on");
  else console.log(`TTL policy rateLimits.expiresAt: could not set it (${response.status}). Set it in the Google Cloud console: Firestore > Time-to-live.`);
}
