"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

/** Fades/slides its children in each time they scroll into view, from whichever side they enter. */
export function Reveal({
  children,
  delay = 0,
  as: Tag = "div",
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  as?: ElementType;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  // Writes data-shown straight onto the node: no re-render, and React never resets it.
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.12) {
          node.dataset.shown = "true";
        } else if (!entry.isIntersecting) {
          // Fully off screen: reset, shifted away from the screen so the shift can't bring it back into view.
          node.dataset.from = entry.boundingClientRect.top < 0 ? "above" : "below";
          delete node.dataset.shown;
        }
      },
      { threshold: [0, 0.12] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag ref={ref} className={`reveal ${className}`} style={{ "--delay": `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}

const PETALS = [
  { left: "6%", dur: "16s", wait: "0s", drift: "60px", scale: 1 },
  { left: "18%", dur: "19s", wait: "4s", drift: "-40px", scale: 0.7 },
  { left: "33%", dur: "14s", wait: "7s", drift: "50px", scale: 0.85 },
  { left: "52%", dur: "21s", wait: "2s", drift: "-70px", scale: 0.6 },
  { left: "68%", dur: "17s", wait: "9s", drift: "40px", scale: 0.9 },
  { left: "81%", dur: "15s", wait: "5s", drift: "-50px", scale: 0.75 },
  { left: "93%", dur: "20s", wait: "11s", drift: "30px", scale: 0.65 },
];

/** Decorative drifting petals (hidden on small screens and with reduced motion). */
export function Petals() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden overflow-hidden md:block">
      {PETALS.map((petal, index) => (
        <span
          key={index}
          className="petal"
          style={{ left: petal.left, scale: petal.scale, "--dur": petal.dur, "--wait": petal.wait, "--drift": petal.drift } as CSSProperties}
        />
      ))}
    </div>
  );
}

/** A one-shot burst of petals (order confirmation). */
export function PetalBurst() {
  const pieces = Array.from({ length: 14 }, (_, index) => {
    const angle = (index / 14) * Math.PI * 2;
    const distance = 90 + (index % 3) * 35;
    return {
      "--bx": `${Math.cos(angle) * distance}px`,
      "--by": `${Math.sin(angle) * distance}px`,
      "--br": `${index * 47}deg`,
      "--bd": `${(index % 4) * 40}ms`,
      opacity: 0.85,
    } as CSSProperties;
  });
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {pieces.map((style, index) => (
        <span key={index} className="burst-petal" style={style} />
      ))}
    </div>
  );
}

/**
 * Animates a copy of `image` flying in an arc to the header basket button.
 * No-op when reduced motion is on or the target is missing.
 */
export function flyToBasket(image: HTMLElement | null) {
  if (!image || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-basket-target]"));
  const target = targets.find((node) => node.offsetParent !== null);
  if (!target) return;
  const from = image.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const size = Math.min(from.width, from.height, 140);
  const clone = document.createElement("div");
  const src = image instanceof HTMLImageElement ? image.currentSrc || image.src : image.querySelector("img")?.currentSrc;
  Object.assign(clone.style, {
    position: "fixed",
    left: `${from.left + from.width / 2 - size / 2}px`,
    top: `${from.top + from.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "999px",
    backgroundImage: src ? `url("${src}")` : "none",
    backgroundColor: "var(--rose)",
    backgroundSize: "cover",
    backgroundPosition: "center",
    boxShadow: "0 12px 30px rgba(60,30,30,.3)",
    zIndex: "100",
    pointerEvents: "none",
  });
  document.body.appendChild(clone);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const animation = clone.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 120}px) scale(0.55)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.12)`, opacity: 0.4 },
    ],
    { duration: 850, easing: "cubic-bezier(0.45, 0, 0.25, 1)" },
  );
  animation.onfinish = () => {
    clone.remove();
    target.classList.remove("animate-bump");
    void target.offsetWidth; // restart the bump animation
    target.classList.add("animate-bump");
  };
}
