"use client";

import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { multiFactor, TotpMultiFactorGenerator, type TotpSecret } from "firebase/auth";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/firebase/client";
import { toast } from "@/lib/shop-state";
import { useCan } from "../team-role";
import { Button, Card, inputClass, PageHeader } from "../ui";

type LogEntry = { id: string; atIso: string; email: string | null; action: string; target: string; summary: string; ip: string };

const actionLabel: Record<string, string> = {
  "shop.save": "Saved shop settings",
  "shop.reset": "Reset the shop",
  "order.update": "Updated an order",
  "order.create": "Added an order by hand",
  "order.edit": "Edited an order added by hand",
  "order.delete": "Deleted an order added by hand",
  "coupon.create": "Created a coupon",
  "coupon.update": "Edited a coupon",
  "coupon.toggle": "Switched a coupon",
  "coupon.delete": "Deleted a coupon",
  "message.update": "Updated a message",
  "message.delete": "Deleted a message",
  "subscriber.delete": "Removed a subscriber",
  "sourcing.save": "Set where a product is bought",
  "team.add": "Added a team member",
  "team.role": "Changed a role",
  "team.remove": "Removed a team member",
  "team.link": "Made a password link",
};

function TwoStep() {
  const { user } = useAuth();
  const [secret, setSecret] = useState<TotpSecret | null>(null);
  const [qr, setQr] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [, refresh] = useState(0);
  if (!user) return null;
  const factors = multiFactor(user).enrolledFactors;

  const start = async () => {
    setBusy(true);
    setError("");
    try {
      const session = await multiFactor(user).getSession();
      const next = await TotpMultiFactorGenerator.generateSecret(session);
      setSecret(next);
      setQr(await QRCode.toDataURL(next.generateQrCodeUrl(user.email ?? "admin", "Phool Ghor admin"), { margin: 1, width: 220 }));
    } catch (err) {
      const errorCode = (err as { code?: string }).code ?? "";
      setError(
        errorCode === "auth/requires-recent-login"
          ? "For safety, sign out and sign in again, then set this up straight away."
          : errorCode === "auth/operation-not-allowed" || errorCode === "auth/admin-restricted-operation"
            ? "Authenticator apps aren't switched on for this Firebase project yet (see the README's security checklist)."
            : "Couldn't start the setup. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const finish = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!secret) return;
    setBusy(true);
    setError("");
    try {
      await multiFactor(user).enroll(TotpMultiFactorGenerator.assertionForEnrollment(secret, code.replace(/\s/g, "")), "Authenticator app");
      setSecret(null);
      setCode("");
      toast("2-step sign-in is on", "From now on you'll enter a code from your app when you sign in.");
      refresh((n) => n + 1);
    } catch {
      setError("That code didn't work. Use the newest code shown in the app.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (uid: string) => {
    try {
      await multiFactor(user).unenroll(uid);
      toast("2-step sign-in turned off");
      refresh((n) => n + 1);
    } catch (err) {
      const errorCode = (err as { code?: string }).code ?? "";
      toast("Couldn't turn it off", errorCode === "auth/requires-recent-login" ? "Sign out and sign in again first." : "Please try again.");
    }
  };

  return (
    <Card title="2-step sign-in" text="Besides your password, sign-in asks for a 6-digit code from an authenticator app on your phone (Google Authenticator, Microsoft Authenticator, 1Password…).">
      {factors.length > 0 ? (
        <ul className="space-y-2">
          {factors.map((factor) => (
            <li key={factor.uid} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line px-4 py-3">
              <span className="text-sm text-ink">
                <strong className="text-sage-ink">On</strong> · {factor.displayName ?? "Authenticator app"}
                {factor.enrollmentTime && <span className="text-subtle"> · since {new Date(factor.enrollmentTime).toLocaleDateString("en-GB")}</span>}
              </span>
              <Button variant="ghost" onClick={() => void remove(factor.uid)}>
                Turn off
              </Button>
            </li>
          ))}
        </ul>
      ) : secret ? (
        <form onSubmit={finish} className="grid gap-6 sm:grid-cols-[220px_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR code to scan with your authenticator app" width={220} height={220} className="rounded-md border border-line bg-white" />
          <div>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-muted">
              <li>Open your authenticator app and scan this code.</li>
              <li>
                Can&apos;t scan? Add a key by hand: <code className="break-all rounded bg-cream px-1.5 py-0.5 font-mono text-xs text-ink">{secret.secretKey}</code>
              </li>
              <li>Type the 6-digit code the app shows.</li>
            </ol>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              pattern="[0-9 ]{6,7}"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              aria-label="Code from the app"
              placeholder="123 456"
              className={`${inputClass} mt-4 max-w-[200px] font-mono tracking-[0.3em]`}
            />
            {error && <p role="alert" className="mt-2 text-xs font-semibold text-rose-ink">{error}</p>}
            <div className="mt-4 flex gap-2">
              <Button type="submit" disabled={busy}>{busy ? "Checking…" : "Turn on"}</Button>
              <Button variant="ghost" onClick={() => setSecret(null)}>Cancel</Button>
            </div>
          </div>
        </form>
      ) : (
        <div>
          <p className="text-sm text-rose-ink">Off. Anyone with your password can open the admin.</p>
          {error && <p role="alert" className="mt-2 text-xs font-semibold text-rose-ink">{error}</p>}
          <Button className="mt-4" disabled={busy} onClick={() => void start()}>
            {busy ? "Starting…" : "Set up an authenticator app"}
          </Button>
        </div>
      )}
    </Card>
  );
}

function ActivityLog() {
  const [entries, setEntries] = useState<LogEntry[] | null>(null);
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, "auditLog"), orderBy("at", "desc"), limit(100)),
        (snap) => setEntries(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LogEntry, "id">) }))),
        (error) => {
          console.error("[audit]", error);
          setEntries([]);
        },
      ),
    [],
  );
  return (
    <Card title="Activity" text="Every change made in the admin: who, what and when (latest 100).">
      {entries === null ? (
        <div className="skeleton h-40 rounded-md" />
      ) : entries.length === 0 ? (
        <p className="py-8 text-center text-sm text-subtle">No admin changes recorded yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {entries.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-sm">
              <span className="min-w-0">
                <strong className="text-ink">{actionLabel[entry.action] ?? entry.action}</strong>
                <span className="text-muted"> · {entry.target}</span>
                {entry.summary && <span className="block text-xs text-subtle">{entry.summary}</span>}
              </span>
              <span className="text-right text-xs text-subtle">
                {new Date(entry.atIso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}
                <span className="block">{entry.email ?? "unknown"} · {entry.ip}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function SecurityView() {
  const canSeeActivity = useCan("admin");
  return (
    <div className="space-y-6">
      <PageHeader title={canSeeActivity ? "Security & activity" : "Security"} text={canSeeActivity ? "Protect your account and see every change made to the shop." : "Protect your account."} />
      <TwoStep />
      {canSeeActivity && <ActivityLog />}
    </div>
  );
}
