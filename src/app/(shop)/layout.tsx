import { ViewTransition } from "react";
import Overlays from "@/components/overlays";
import VisitorAnalytics from "@/components/visitor-analytics";
import ShopGate from "@/components/shop-gate";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import ThemeScope from "@/components/theme-scope";
import { AuthProvider } from "@/lib/auth";
import { ShopDataProvider } from "@/lib/shop-data";
import { getShopDataRaw } from "@/lib/shop-data.server";

export default async function ShopLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const shopData = await getShopDataRaw();
  return (
    <ShopDataProvider initial={shopData}>
    <AuthProvider>
    <ThemeScope className="flex min-h-screen flex-col bg-paper">
      <ShopGate>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded focus:bg-rose focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <SiteHeader />
      <ViewTransition>
        <main id="main" className="flex-1">
          {children}
        </main>
      </ViewTransition>
      <SiteFooter />
      <Overlays />
      </ShopGate>
      <VisitorAnalytics />
    </ThemeScope>
    </AuthProvider>
    </ShopDataProvider>
  );
}
