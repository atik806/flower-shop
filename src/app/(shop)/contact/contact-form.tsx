"use client";

import { useState } from "react";
import { toast } from "@/lib/shop-state";

const input = "mt-2 w-full rounded-md border border-line bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-rose-ink";

export default function ContactForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  if (sent) {
    return (
      <div className="animate-rise rounded-lg bg-sage p-8 text-sage-ink">
        <p className="display-font text-2xl font-bold">Thank you, message received.</p>
        <p className="mt-2 text-sm">A florist will reply within the hour (9 am to 10 pm).</p>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const email = String(data.get("email") ?? "").trim();
        if (String(data.get("name") ?? "").trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || String(data.get("message") ?? "").trim().length < 10) {
          setError("Please add your name, a valid email and a short message.");
          return;
        }
        setSent(true);
        toast("Message sent", "We'll get back to you shortly.");
      }}
      className="space-y-5 rounded-lg border border-line bg-surface p-6 sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block"><span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Name</span><input name="name" className={input} autoComplete="name" /></label>
        <label className="block"><span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Email</span><input name="email" type="email" className={input} autoComplete="email" /></label>
      </div>
      <label className="block">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Topic</span>
        <select name="topic" className={input}>
          <option>An existing order</option>
          <option>A custom arrangement</option>
          <option>Corporate or event flowers</option>
          <option>Something else</option>
        </select>
      </label>
      <label className="block"><span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Order number (optional)</span><input name="order" className={input} placeholder="PG-123456" /></label>
      <label className="block"><span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Message</span><textarea name="message" rows={5} className={`${input} resize-none`} /></label>
      {error && <p role="alert" className="text-xs font-semibold text-rose-ink">{error}</p>}
      <button className="press w-full bg-rose py-4 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark">Send message</button>
    </form>
  );
}
