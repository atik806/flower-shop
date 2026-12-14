"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/icons";

export default function NewsletterForm({ tone = "light" }: { tone?: "light" | "dark" }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "error" | "done">("idle");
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
      onSubmit={(event) => {
        event.preventDefault();
        setState(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? "done" : "error");
      }}
      className="mt-5 max-w-[460px]"
    >
      <div className={`flex border-b pb-2 ${dark ? "border-white/30" : "border-sage-line"}`}>
        <input
          type="email"
          aria-label="Email address"
          aria-invalid={state === "error"}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setState("idle");
          }}
          placeholder="Your email address"
          className={`w-full bg-transparent text-sm outline-none ${dark ? "text-white placeholder:text-on-bark-subtle" : "text-ink"}`}
        />
        <button type="submit" className={`tap press shrink-0 text-xs font-bold uppercase tracking-widest ${dark ? "text-on-bark-accent hover:text-white" : "text-sage-ink"}`}>
          Subscribe →
        </button>
      </div>
      {state === "error" && <p className={`mt-2 text-xs ${dark ? "text-on-bark-accent" : "text-rose-ink"}`}>Please enter a valid email address.</p>}
    </form>
  );
}
