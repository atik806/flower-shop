import type { Metadata, Viewport } from "next";
import { DM_Sans, Playfair_Display } from "next/font/google";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = DM_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

// Every page that can be indexed writes its own title, description and canonical link (src/lib/seo.ts);
// these are the fallbacks for the rest (basket, checkout, not found…).
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Phool Ghor | Same-day flower delivery in Dhaka", template: "%s | Phool Ghor" },
  description: "Hand-tied bouquets, delivered the same day across Dhaka.",
  applicationName: "Phool Ghor",
  openGraph: { type: "website", siteName: "Phool Ghor", locale: "en_BD", images: [{ url: "/images/share-cover.jpg", width: 1200, height: 630, alt: "Phool Ghor: same-day flower delivery in Dhaka" }] },
  // Phone numbers are already links; stops iPhones restyling other numbers (order ids, prices).
  formatDetection: { telephone: false },
  // Google Search Console ownership code (Settings → Ownership verification → HTML tag).
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fffaf3" },
    { media: "(prefers-color-scheme: dark)", color: "#181b14" },
  ],
};

// Runs before first paint so a saved dark theme never flashes light.
const themeScript = `(function(){try{var m=localStorage.getItem("phoolghor-theme");if(m!=="dark"&&m!=="system")m="light";var d=m==="dark"||(m==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.dataset.theme=m;}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
