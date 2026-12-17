"use client";

import { useState } from "react";
import { apiError, apiFetch } from "@/lib/firebase/fetch";
import { contactTopics } from "@/lib/messages";
import { toast } from "@/lib/shop-state";

const input = "mt-2 w-full rounded-md border border-line bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-rose-ink";

export default function ContactForm() {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  if (sent) {
    return (
      <div role="status" className="animate-rise rounded-lg bg-sage p-8 text-sage-ink">
        <p className="display-font text-2xl font-bold">Thank you, message received.</p>
        <p className="mt-2 text-sm">A florist will reply within the hour (9 am to 10 pm).</p>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        if (sending) return;
        const data = new FormData(event.currentTarget);
        const field = (name: string) => String(data.get(name) ?? "").trim();
        const email = field("email");
        if (field("name").length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || field("message").length < 10) {
          setError("Please add your name, a valid email and a short message.");
          return;
        }
        setError("");
        setSending(true);
        try {
          const { ok, data: result } = await apiFetch("/api/contact", {
            method: "POST",
            json: { name: field("name"), email, topic: field("topic"), order: field("order"), message: field("message"), website: field("website") },
          });
          if (!ok) {
            setError(apiError(result, "We couldn't send your message. Please try again, or call us."));
            return;
          }
          setSent(true);
          toast("Message sent", "We'll get back to you shortly.");
        } catch {
          setError("We couldn't send your message. Check your connection and try again.");
        } finally {
          setSending(false);
        }
      }}
      className="relative space-y-5 rounded-lg border border-line bg-surface p-6 sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block"><span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Name</span><input name="name" maxLength={80} className={input} autoComplete="name" /></label>
        <label className="block"><span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Email</span><input name="email" type="email" maxLength={120} className={input} autoComplete="email" /></label>
      </div>
      <label className="block">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Topic</span>
        <select name="topic" className={input}>
          {contactTopics.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </select>
      </label>
      <label className="block"><span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Order number (optional)</span><input name="order" maxLength={20} className={input} placeholder="PG-ABCD2345" /></label>
      <label className="block"><span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Message</span><textarea name="message" rows={5} maxLength={2000} className={`${input} resize-none`} /></label>
      {/* Spam trap: hidden from people, bots fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {error && <p role="alert" className="text-xs font-semibold text-rose-ink">{error}</p>}
      <button disabled={sending} className="press w-full bg-rose py-4 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark disabled:opacity-60">
        {sending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
