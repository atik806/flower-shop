"use client";

import { useCallback, useEffect, useState } from "react";
import { MailIcon, TrashIcon } from "@/components/icons";
import { useAuth } from "@/lib/auth";
import { apiError, apiFetch } from "@/lib/firebase/fetch";
import { csvCell, type ContactMessage, type Subscriber } from "@/lib/messages";
import { toast } from "@/lib/shop-state";
import { useCan } from "../team-role";
import { Button, Card, PageHeader } from "../ui";

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });

function MessageItem({ message, onChange }: { message: ContactMessage; onChange: () => void }) {
  const canDelete = useCan("admin");
  const [busy, setBusy] = useState(false);
  const act = async (method: "PATCH" | "DELETE", body?: unknown) => {
    setBusy(true);
    const { ok, data } = await apiFetch(`/api/admin/messages/${message.id}`, { method, json: body });
    setBusy(false);
    if (!ok) return toast("Couldn't update the message", apiError(data));
    onChange();
  };
  const subject = `Re: ${message.topic}${message.order ? ` (${message.order})` : ""} — Phool Ghor`;
  const done = message.status === "done";
  return (
    <li className={`py-4 ${done ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="min-w-0 text-sm">
          {!done && <span className="mr-2 rounded-full bg-rose px-2 py-0.5 text-[10px] font-bold uppercase text-white">New</span>}
          <strong className="text-ink">{message.name}</strong>
          <span className="text-muted"> · {message.email}</span>
        </p>
        <span className="text-xs text-subtle">{when(message.atIso)}</span>
      </div>
      <p className="mt-1 text-xs font-semibold text-muted">
        {message.topic}
        {message.order && <> · Order {message.order}</>}
      </p>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm text-ink">{message.message}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={`mailto:${encodeURIComponent(message.email)}?subject=${encodeURIComponent(subject)}`}
          className="press inline-flex items-center gap-2 rounded-md bg-rose px-4 py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-white hover:bg-rose-dark"
        >
          <MailIcon size={14} /> Reply
        </a>
        <Button variant="ghost" disabled={busy} onClick={() => void act("PATCH", { status: done ? "new" : "done" })}>
          {done ? "Mark as new" : "Mark done"}
        </Button>
        {canDelete && (
          <Button variant="danger" disabled={busy} onClick={() => void act("DELETE")}>
            <TrashIcon size={14} /> Delete
          </Button>
        )}
      </div>
    </li>
  );
}

function Subscribers({ list, onChange }: { list: Subscriber[]; onChange: () => void }) {
  const copy = async () => {
    await navigator.clipboard.writeText(list.map((s) => s.email).join(", "));
    toast("Emails copied", `${list.length} address${list.length === 1 ? "" : "es"} on your clipboard.`);
  };
  const download = () => {
    const csv = ["email,signed_up", ...list.map((s) => `${csvCell(s.email)},${csvCell(s.atIso)}`)].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "phool-ghor-newsletter.csv" });
    link.click();
    URL.revokeObjectURL(url);
  };
  const remove = async (subscriber: Subscriber) => {
    const { ok, data } = await apiFetch(`/api/admin/subscribers/${subscriber.id}`, { method: "DELETE" });
    if (!ok) return toast("Couldn't remove them", apiError(data));
    toast("Removed", `${subscriber.email} is off the list.`);
    onChange();
  };
  return (
    <Card
      title={`Newsletter subscribers (${list.length})`}
      text="People who signed up in the footer. Remove anyone who asks to unsubscribe."
      actions={
        list.length > 0 && (
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => void copy()}>Copy emails</Button>
            <Button variant="ghost" onClick={download}>Download CSV</Button>
          </div>
        )
      }
    >
      {list.length === 0 ? (
        <p className="py-8 text-center text-sm text-subtle">No subscribers yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((subscriber) => (
            <li key={subscriber.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="min-w-0 break-all text-ink">{subscriber.email}</span>
              <span className="flex shrink-0 items-center gap-3 text-xs text-subtle">
                {when(subscriber.atIso)}
                <button type="button" aria-label={`Remove ${subscriber.email}`} onClick={() => void remove(subscriber)} className="tap rounded-full p-1.5 text-muted hover:bg-blush hover:text-rose-ink">
                  <TrashIcon size={16} />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function MessagesView() {
  const { user } = useAuth();
  const canSeeSubscribers = useCan("admin");
  const [data, setData] = useState<{ messages: ContactMessage[]; subscribers: Subscriber[] } | null>(null);
  const [error, setError] = useState("");
  const [showDone, setShowDone] = useState(false);

  const load = useCallback(async () => {
    const { ok, data: result } = await apiFetch("/api/admin/messages");
    if (!ok) return setError(apiError(result, "Couldn't load the messages."));
    setError("");
    setData(result as { messages: ContactMessage[]; subscribers: Subscriber[] });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the API once signed in
    if (user) void load();
  }, [user, load]);

  const messages = data?.messages.filter((m) => showDone || m.status !== "done") ?? [];
  const newCount = data?.messages.filter((m) => m.status !== "done").length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages"
        text={canSeeSubscribers ? "What customers sent from the Contact page, and who signed up for the newsletter." : "What customers sent from the Contact page."}
        actions={<Button variant="ghost" onClick={() => void load()}>Refresh</Button>}
      />
      {error && <p role="alert" className="rounded-md border border-rose/40 bg-blush p-4 text-sm text-rose-ink">{error}</p>}
      <Card
        title={`Contact messages${newCount ? ` (${newCount} new)` : ""}`}
        text="Reply opens your email app. Mark a message done once it's handled."
        actions={
          <label className="flex items-center gap-2 text-xs font-semibold text-muted">
            <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Show done
          </label>
        }
      >
        {data === null ? (
          <div className="skeleton h-40 rounded-md" />
        ) : messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-subtle">{data.messages.length ? "All messages are done." : "No messages yet."}</p>
        ) : (
          <ul className="divide-y divide-line">
            {messages.map((message) => (
              <MessageItem key={message.id} message={message} onChange={() => void load()} />
            ))}
          </ul>
        )}
      </Card>
      {data && canSeeSubscribers && <Subscribers list={data.subscribers} onChange={() => void load()} />}
    </div>
  );
}
