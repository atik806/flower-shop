"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDownIcon } from "@/components/icons";

export function AccordionItem({ title, children, defaultOpen = false }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className="border-b border-line">
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between gap-4 py-5 text-left text-[15px] font-semibold text-ink hover:text-rose-ink">
          {title}
          <ChevronDownIcon size={18} className={`shrink-0 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        </button>
      </h3>
      <div id={id} className="accordion-panel" data-open={open}>
        <div>
          <div className="pb-5 text-sm leading-7 text-muted">{children}</div>
        </div>
      </div>
    </div>
  );
}
