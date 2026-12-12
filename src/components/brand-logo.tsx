"use client";

import Image from "next/image";
import { useShopData } from "@/lib/shop-data";

const LOGOS = {
  // House, rose and "Phool Ghor" without the tagline: for headers and menus.
  lockup: { light: "/brand/phool-ghor-lockup.png", dark: "/brand/phool-ghor-lockup-dark.png", width: 480, height: 350 },
  // The full logo with "Flowers • Happiness • Always" and the ribbon.
  full: { light: "/brand/phool-ghor-logo.png", dark: "/brand/phool-ghor-logo-dark.png", width: 720, height: 634 },
} as const;

type Props = {
  variant?: keyof typeof LOGOS;
  /** "auto" follows the site theme; "onDark" always uses the light-ink logo (for dark panels like the footer). */
  tone?: "auto" | "onDark";
  /** Set the height here (for example "h-14"); the width follows the logo's shape. */
  className?: string;
  priority?: boolean;
  sizes?: string;
};

export default function BrandLogo({ variant = "lockup", tone = "auto", className = "h-14", priority, sizes = "160px" }: Props) {
  const logo = LOGOS[variant];
  const custom = useShopData().site.brand.logo;
  if (custom) {
    // An uploaded logo replaces both versions; it is shown as uploaded in light and dark mode.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={custom} alt="Phool Ghor" draggable={false} className={`block w-auto select-none object-contain ${className}`} />
    );
  }
  const common = { width: logo.width, height: logo.height, priority, sizes, draggable: false } as const;
  if (tone === "onDark") {
    return <Image {...common} src={logo.dark} alt="Phool Ghor" className={`block w-auto select-none ${className}`} />;
  }
  return (
    <span className={`relative block shrink-0 ${className}`} style={{ aspectRatio: `${logo.width} / ${logo.height}` }}>
      <Image {...common} src={logo.light} alt="Phool Ghor" className="logo-light block h-full w-auto select-none" />
      <Image {...common} src={logo.dark} alt="" aria-hidden className="logo-dark absolute inset-0 h-full w-auto select-none" />
    </span>
  );
}
