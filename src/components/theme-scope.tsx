"use client";

import { useEffect } from "react";
import { useShopData } from "@/lib/shop-data";
import type { SnowAmount } from "@/lib/theme";

const flakeCount: Record<SnowAmount, number> = { light: 26, medium: 48, heavy: 85 };

// Deterministic "random" numbers, so every render places the same flakes.
// Rounded to 2 decimals so the server's HTML and the browser's numbers match exactly.
const rand = (index: number, salt: number) => {
  const x = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return Math.round((x - Math.floor(x)) * 100) / 100;
};
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Falling snow: purely decorative, hidden for reduced motion in CSS. */
export function Snowfall({ amount }: { amount: SnowAmount }) {
  const count = flakeCount[amount];
  return (
    <div className="snowfall" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const left = `${Math.round(rand(i, 1) * 100)}%`;
        const duration = r2(9 + rand(i, 2) * 12);
        const delay = r2(-rand(i, 3) * duration);
        if (i % 9 === 0) {
          return (
            <span
              key={i}
              className="snowflake-glyph"
              style={{ left, fontSize: `${r2(10 + rand(i, 4) * 10)}px`, animationDuration: `${r2(duration * 1.2)}s`, animationDelay: `${delay}s`, opacity: 0.85 }}
            >
              ❄
            </span>
          );
        }
        const size = `${r2(3 + rand(i, 4) * 5)}px`;
        return (
          <span
            key={i}
            className="snowflake"
            style={{
              left,
              width: size,
              height: size,
              opacity: r2(0.55 + rand(i, 5) * 0.45),
              animationDuration: `${duration}s, ${r2(2.5 + rand(i, 6) * 3)}s`,
              animationDelay: `${delay}s, ${r2(-rand(i, 7) * 3)}s`,
            }}
          />
        );
      })}
    </div>
  );
}

/**
 * Applies the admin's colour theme and season to the storefront: as attributes on this wrapper
 * (server-rendered, so no flash) and on <html> (so the page background and anything drawn
 * outside the wrapper match).
 */
export default function ThemeScope({ children, className }: { children: React.ReactNode; className?: string }) {
  const { theme } = useShopData();
  const winter = theme.winter.on;
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.palette = theme.palette;
    if (winter) root.dataset.season = "winter";
    else delete root.dataset.season;
    return () => {
      delete root.dataset.palette;
      delete root.dataset.season;
    };
  }, [theme.palette, winter]);
  return (
    <div data-palette={theme.palette} data-season={winter ? "winter" : undefined} className={className}>
      {children}
      {winter && theme.winter.snow && <Snowfall amount={theme.winter.snowAmount} />}
    </div>
  );
}
