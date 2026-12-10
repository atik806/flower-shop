import type { Metadata, Viewport } from "next";
import { DM_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = DM_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("http://localhost:3101"),
  title: { default: "Lumiere Flowers | Same-day flower delivery in Dhaka", template: "%s | Lumiere Flowers" },
  description: "Hand-tied bouquets, flower & cake combos and plants, delivered the same day across Dhaka. Order by 2 pm. Pay with bKash, Nagad, card or cash on delivery.",
  openGraph: { type: "website", siteName: "Lumiere Flowers", images: ["/images/hero-garden-bouquet.jpg"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fffaf6" },
    { media: "(prefers-color-scheme: dark)", color: "#1d1715" },
  ],
};

// Runs before first paint so a saved dark theme never flashes light.
const themeScript = `(function(){try{var m=localStorage.getItem("lumiere-theme");if(m!=="dark"&&m!=="system")m="light";var d=m==="dark"||(m==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.dataset.theme=m;}catch(e){}})();`;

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
