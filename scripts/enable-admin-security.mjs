// Switch on the Firebase Authentication settings the admin's security relies on, using the
// service account in .env.local:
//   - authenticator-app (TOTP) 2-step sign-in, which the admin sets up under Security & activity
//   - email enumeration protection (sign-in errors don't reveal which emails have accounts)
//   node scripts/enable-admin-security.mjs
// Needs "Firebase Authentication with Identity Platform" (Firebase console > Authentication > Settings).

import { existsSync, readFileSync } from "node:fs";
import { cert } from "firebase-admin/app";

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
const { access_token: token } = await cert(account).getAccessToken();

const url = `https://identitytoolkit.googleapis.com/admin/v2/projects/${account.project_id}/config?updateMask=mfa,emailPrivacyConfig`;
const response = await fetch(url, {
  method: "PATCH",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-Goog-User-Project": account.project_id },
  body: JSON.stringify({
    mfa: { state: "ENABLED", providerConfigs: [{ state: "ENABLED", totpProviderConfig: { adjacentIntervals: 1 } }] },
    emailPrivacyConfig: { enableImprovedEmailPrivacy: true },
  }),
});
if (response.ok) {
  console.log("Authenticator-app 2-step sign-in: on");
  console.log("Email enumeration protection: on");
} else {
  console.error(`Couldn't update the settings (${response.status}):`, await response.text());
  console.error("Upgrade to Firebase Authentication with Identity Platform first (Firebase console > Authentication > Settings).");
  process.exit(1);
}
