"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/icons";
import { apiError, apiFetch } from "@/lib/firebase/fetch";

export default function NewsletterForm({ tone = "light" }: { tone?: "light" | "dark" }) {
  const [email, setEmail] = useState("");
  const [trap, setTrap] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "error" | "done">("idle");
  const [error, setError] = useState("");
  const dark = tone === "dark";

  if (state === "done") {
    return (
      <p role="status" className={`animate-rise mt-5 flex items-center gap-2 text-sm ${dark ? "text-on-bark" : "text-sage-ink"}`}>
        <CheckIcon size={18} /> You&apos;re on the list. Welcome to the Phool Ghor letter.
      </p>
    );
  }

  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        if (state === "sending") return;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
          setError("Please enter a valid email address.");
          setState("error");
          return;
        }
        setState("sending");
        try {
          const { ok, data } = await apiFetch("/api/newsletter", { method: "POST", json: { email: email.trim(), website: trap } });
          if (ok) {
            setState("done");
            return;
          }
          setError(apiError(data, "We couldn't sign you up. Please try again."));
        } catch {
          setError("We couldn't sign you up. Check your connection and try again.");
        }
        setState("error");
      }}
      className="relative mt-5 max-w-[460px]"
    >
      <div className={`flex border-b pb-2 ${dark ? "border-white/30" : "border-sage-line"}`}>
        <input
          type="email"
          aria-label="Email address"
          aria-invalid={state === "error"}
          maxLength={120}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setState("idle");
          }}
          placeholder="Your email address"
          className={`w-full bg-transparent text-sm outline-none ${dark ? "text-white placeholder:text-on-bark-subtle" : "text-ink"}`}
        />
        {/* Spam trap: hidden from people, bots fill it in. */}
        <input aria-hidden="true" tabIndex={-1} autoComplete="off" name="website" value={trap} onChange={(event) => setTrap(event.target.value)} className="absolute -left-[9999px] h-px w-px opacity-0" />
        <button type="submit" disabled={state === "sending"} className={`tap press shrink-0 text-xs font-bold uppercase tracking-widest disabled:opacity-60 ${dark ? "text-on-bark-accent hover:text-white" : "text-sage-ink"}`}>
          {state === "sending" ? "Sending…" : "Subscribe →"}
        </button>
      </div>
      {state === "error" && <p role="alert" className={`mt-2 text-xs ${dark ? "text-on-bark-accent" : "text-rose-ink"}`}>{error}</p>}
    </form>
  );
}
