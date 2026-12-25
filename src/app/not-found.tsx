import Link from "next/link";
import ClosedPage from "@/components/closed-page";
import Overlays from "@/components/overlays";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import ThemeScope from "@/components/theme-scope";
import { ShopDataProvider } from "@/lib/shop-data";
import { getShopDataRaw } from "@/lib/shop-data.server";

export default async function NotFound() {
  const shopData = await getShopDataRaw();
  if (shopData.closure?.on) {
    return (
      <ShopDataProvider initial={shopData}>
        <ThemeScope>
          <ClosedPage />
        </ThemeScope>
      </ShopDataProvider>
    );
  }
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <SiteHeader />
      <main id="main" className="hero-glow flex flex-1 items-center justify-center px-5 py-24 text-center">
        <div>
          <p className="animate-rise display-font text-[120px] font-bold leading-none text-rose-ink/30 sm:text-[160px]">404</p>
          <h1 className="animate-rise display-font -mt-6 text-4xl font-bold text-ink sm:text-5xl" style={{ animationDelay: "120ms" }}>
            This page has wilted.
          </h1>
          <p className="animate-rise mx-auto mt-4 max-w-[400px] text-sm leading-6 text-muted" style={{ animationDelay: "240ms" }}>
            The link may be old or mistyped. Fresh flowers are just a click away.
          </p>
          <div className="animate-rise mt-8 flex flex-wrap justify-center gap-3" style={{ animationDelay: "360ms" }}>
            <Link href="/shop" className="press bg-rose px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark">Shop flowers</Link>
            <Link href="/" className="press border border-line-strong px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-ink hover:border-rose-ink">Home</Link>
          </div>
        </div>
      </main>
      <SiteFooter />
      <Overlays />
    </div>
  );
}
