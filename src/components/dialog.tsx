"use client";

import { useEffect, useRef, type ReactNode } from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal surface: focus trap, Esc to close, body scroll lock, focus restored on close.
 * `variant` picks the entrance animation and placement.
 */
export function Dialog({
  open,
  onClose,
  label,
  variant = "right",
  children,
  className = "",
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  variant?: "right" | "left" | "top" | "bottom";
  children: ReactNode;
  className?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const first = panel?.querySelector<HTMLElement>("[data-autofocus]") ?? panel?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((node) => node.offsetParent !== null);
      if (items.length === 0) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const placement = {
    right: "absolute right-0 top-0 h-full w-full max-w-[440px] animate-drawer",
    left: "absolute left-0 top-0 h-full w-[86%] max-w-[360px] animate-drawer-left",
    top: "mx-auto mt-[10vh] w-[calc(100%-2rem)] max-w-[680px] animate-drop",
    bottom: "absolute bottom-0 left-0 right-0 max-h-[88vh] rounded-t-2xl animate-sheet",
  }[variant];

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="animate-fade absolute inset-0 bg-[#2a1c19]/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label={label} className={`${placement} overflow-y-auto bg-paper shadow-2xl ${className}`}>
        {children}
      </div>
    </div>
  );
}
