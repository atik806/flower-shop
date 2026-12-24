"use client";

import { collection, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";
import { Dialog } from "@/components/dialog";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/firebase/client";
import { apiError, apiFetch } from "@/lib/firebase/fetch";
import { toast } from "@/lib/shop-state";
import { isMemberRole, memberRoles, roleInfo, TEAM, type MemberRole, type TeamMember } from "@/lib/team";
import { Button, Card, Field, inputClass, PageHeader } from "../ui";

type Invite = { name: string; email: string; link: string };

function RolePicker({ value, onChange }: { value: MemberRole; onChange: (role: MemberRole) => void }) {
  return (
    <fieldset>
      <legend className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">What they can do</legend>
      <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
        {memberRoles.map((role) => (
          <label key={role} className={`flex cursor-pointer gap-3 rounded-md border p-3 transition ${value === role ? "border-rose bg-blush-soft" : "border-line hover:border-rose-ink"}`}>
            <input type="radio" name="role" value={role} checked={value === role} onChange={() => onChange(role)} className="mt-0.5 accent-rose" />
            <span>
              <span className="block text-sm font-bold text-ink">{roleInfo[role].label}</span>
              <span className="mt-0.5 block text-xs leading-5 text-subtle">{roleInfo[role].text}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function AddPerson({ onAdded }: { onAdded: (invite: Invite) => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<MemberRole>("staff");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const person = { name: name.trim(), email: email.trim().toLowerCase() };
    const { ok, data } = await apiFetch("/api/admin/team", { method: "POST", json: { ...person, role } }).catch(() => ({ ok: false, data: null }));
    setBusy(false);
    if (!ok) return setError(apiError(data, "Couldn't add this person. Please try again."));
    setName("");
    setEmail("");
    setRole("staff");
    onAdded({ ...person, link: (data as { link?: string }).link ?? "" });
  };

  return (
    <Card title="Add someone" text="You'll get a link to send them. They use it to choose their own password.">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <input required maxLength={60} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Email" hint="They sign in at /admin with this.">
            <input required type="email" maxLength={120} autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </Field>
        </div>
        <RolePicker value={role} onChange={setRole} />
        {error && <p role="alert" className="text-xs font-semibold text-rose-ink">{error}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Adding…" : "Add to the team"}</Button>
      </form>
    </Card>
  );
}

function InviteDialog({ invite, onClose }: { invite: Invite | null; onClose: () => void }) {
  if (!invite) return null;
  const message = `Hi ${invite.name}, you can now sign in to the Phool Ghor shop admin.\n\n1. Choose your password: ${invite.link}\n2. Sign in at ${window.location.origin}/admin with ${invite.email}`;
  const copy = () =>
    navigator.clipboard.writeText(message).then(
      () => toast("Copied", "Paste it in a private message to them."),
      () => toast("Couldn't copy", "Select the link and copy it by hand."),
    );
  return (
    <Dialog open onClose={onClose} label="Password link" variant="top" className="rounded-lg p-6">
      <h2 className="display-font text-2xl font-bold text-ink">Send {invite.name} this link</h2>
      {invite.link ? (
        <>
          <p className="mt-3 text-sm leading-6 text-muted">
            It lets them choose a password for <strong className="break-all text-ink">{invite.email}</strong>. It works once and runs out after about an hour. Send it only to them: whoever opens it first sets the password.
          </p>
          <input readOnly value={invite.link} aria-label="Password link" onFocus={(e) => e.target.select()} className={`${inputClass} mt-4 font-mono text-xs`} />
        </>
      ) : (
        <p role="alert" className="mt-3 text-sm leading-6 text-rose-ink">
          They&apos;re on the team, but the link couldn&apos;t be made. Close this and tap “Password link” next to their name.
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Done</Button>
        {invite.link && (
          <>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="press inline-flex items-center justify-center rounded-md border border-line-strong px-4 py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-ink hover:border-rose-ink hover:text-rose-ink"
            >
              WhatsApp
            </a>
            <Button onClick={() => void copy()}>Copy message</Button>
          </>
        )}
      </div>
    </Dialog>
  );
}

function RemoveDialog({ member, onClose }: { member: TeamMember | null; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  if (!member) return null;
  const remove = async () => {
    setBusy(true);
    const { ok, data } = await apiFetch(`/api/admin/team/${member.uid}`, { method: "DELETE" }).catch(() => ({ ok: false, data: null }));
    setBusy(false);
    if (!ok) return toast("Couldn't remove them", apiError(data));
    toast("Removed", `${member.name} can't open the admin any more.`);
    onClose();
  };
  return (
    <Dialog open onClose={onClose} label="Remove from the team" variant="top" className="rounded-lg p-6">
      <h2 className="display-font text-2xl font-bold text-ink">Remove {member.name}?</h2>
      <p className="mt-3 text-sm leading-6 text-muted">
        <span className="break-all">{member.email}</span> loses access to the admin straight away. What they did stays in the activity log, and you can add them again later.
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="danger" disabled={busy} onClick={() => void remove()}>{busy ? "Removing…" : "Remove"}</Button>
      </div>
    </Dialog>
  );
}

function MemberRow({ member, onInvite, onRemove }: { member: TeamMember; onInvite: (invite: Invite) => void; onRemove: () => void }) {
  const [busy, setBusy] = useState(false);
  const setRole = async (role: MemberRole) => {
    setBusy(true);
    const { ok, data } = await apiFetch(`/api/admin/team/${member.uid}`, { method: "PATCH", json: { role } }).catch(() => ({ ok: false, data: null }));
    setBusy(false);
    if (!ok) return toast("Couldn't change the role", apiError(data));
    toast(`${member.name} is now ${roleInfo[role].label}`);
  };
  const newLink = async () => {
    setBusy(true);
    const { ok, data } = await apiFetch(`/api/admin/team/${member.uid}/link`, { method: "POST" }).catch(() => ({ ok: false, data: null }));
    setBusy(false);
    if (!ok) return toast("Couldn't make the link", apiError(data));
    onInvite({ name: member.name, email: member.email, link: (data as { link: string }).link });
  };
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-4">
      <span className="min-w-0">
        <strong className="block text-sm text-ink">{member.name}</strong>
        <span className="block break-all text-xs text-subtle">{member.email}</span>
        <span className="block text-xs text-subtle">Added {new Date(member.addedAt).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" })}</span>
      </span>
      <span className="flex flex-wrap items-center gap-2">
        <select aria-label={`Role of ${member.name}`} value={member.role} disabled={busy} onChange={(e) => void setRole(e.target.value as MemberRole)} className={`${inputClass} !w-auto`}>
          {memberRoles.map((role) => (
            <option key={role} value={role}>{roleInfo[role].label}</option>
          ))}
        </select>
        <Button variant="ghost" disabled={busy} onClick={() => void newLink()}>Password link</Button>
        <Button variant="danger" disabled={busy} onClick={onRemove}>Remove</Button>
      </span>
    </li>
  );
}

export default function TeamView() {
  const { user } = useAuth();
  const [members, setMembers] = useState<TeamMember[] | null>(null);
  const [error, setError] = useState("");
  const [invite, setInvite] = useState<Invite | null>(null);
  const [removing, setRemoving] = useState<TeamMember | null>(null);

  useEffect(
    () =>
      onSnapshot(
        collection(db, TEAM),
        (snap) => {
          setError("");
          setMembers(
            snap.docs
              .map((d) => ({ ...(d.data() as TeamMember), uid: d.id }))
              .filter((m) => isMemberRole(m.role)) // the owner's document has no role
              .sort((a, b) => a.addedAt.localeCompare(b.addedAt)),
          );
        },
        (cause) => {
          console.error("[team]", cause);
          setError("Couldn't load the team. Refresh the page to try again.");
        },
      ),
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Team" text="Let other people help run the shop, each with their own sign-in. Everything they change shows under Security & activity." />
      <AddPerson onAdded={setInvite} />
      <Card title="People with access">
        {error && <p role="alert" className="text-sm text-rose-ink">{error}</p>}
        <ul className="divide-y divide-line">
          <li className="flex items-center justify-between gap-3 pb-4">
            <span className="min-w-0">
              <strong className="block text-sm text-ink">You</strong>
              <span className="block break-all text-xs text-subtle">{user?.email}</span>
            </span>
            <span className="rounded-full bg-sage px-3 py-1 text-[11px] font-bold text-sage-ink">{roleInfo.owner.label}</span>
          </li>
          {members?.map((member) => (
            <MemberRow key={member.uid} member={member} onInvite={setInvite} onRemove={() => setRemoving(member)} />
          ))}
        </ul>
        {members === null && !error && <div className="skeleton h-16 rounded-md" />}
        {members?.length === 0 && <p className="border-t border-line pt-5 text-center text-sm text-subtle">Nobody else yet. Add someone above.</p>}
      </Card>
      <InviteDialog invite={invite} onClose={() => setInvite(null)} />
      <RemoveDialog member={removing} onClose={() => setRemoving(null)} />
    </div>
  );
}
