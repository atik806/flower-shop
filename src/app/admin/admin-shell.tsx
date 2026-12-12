"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import BrandLogo from "@/components/brand-logo";
import { Dialog } from "@/components/dialog";
import { ArrowRightIcon, BagIcon, ClockIcon, GiftIcon, HomeIcon, MenuIcon, PageIcon, PercentIcon, SearchIcon, StarIcon, TagIcon, TruckIcon, CloseIcon } from "@/components/icons";
import { Toaster } from "@/components/overlays";
import ThemeToggle from "@/components/theme-toggle";
import { resetShopData, sectionInfo, useShopData, type SectionKey } from "@/lib/shop-data";
import { ordersStore, toast } from "@/lib/shop-state";
import { useHydrated } from "@/lib/store";
import { ADMIN_PASSCODE, adminSessionStore, resetDemoOrders, useAllOrders, useEnsureDemoOrders } from "./admin-data";
import { Button, inputClass } from "./ui";

const nav = [
  { href: "/admin", label: "Overview", icon: ClockIcon },
  { href: "/admin/orders", label: "Orders", icon: BagIcon },
  { href: "/admin/products", label: "Products", icon: SearchIcon },
  { href: "/admin/offers", label: "Offers", icon: PercentIcon },
  { href: "/admin/sections", label: "Sections & payments", icon: GiftIcon },
  { href: "/admin/delivery", label: "Delivery & add-ons", icon: TruckIcon },
  { href: "/admin/content", label: "Store content", icon: MenuIcon },
  { href: "/admin/home", label: "Home page", icon: HomeIcon },
  { href: "/admin/product-page", label: "Product page", icon: TagIcon },
  { href: "/admin/reviews", label: "Reviews", icon: StarIcon },
  { href: "/admin/pages", label: "Info pages", icon: PageIcon },
];

function LockScreen() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (code.trim() === ADMIN_PASSCODE) adminSessionStore.set(true);
          else setError("That passcode isn't right.");
        }}
        className="animate-rise w-full max-w-[380px] rounded-lg border border-line bg-surface p-8 shadow-[0_20px_60px_rgba(60,35,30,0.08)]"
      >
        <BrandLogo variant="full" sizes="180px" className="mx-auto h-36" />
        <p className="mt-2 text-center text-[11px] font-bold uppercase tracking-[0.18em] text-subtle">Shop admin</p>
        <p className="mt-3 text-sm text-muted">Enter the admin passcode to manage the shop.</p>
        <input
          type="password"
          autoFocus
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError("");
          }}
          aria-label="Admin passcode"
          placeholder="Passcode"
          className={`${inputClass} mt-6`}
        />
        {error && <p className="mt-2 text-xs font-semibold text-rose-ink">{error}</p>}
        <Button type="submit" className="mt-5 w-full">
          Unlock
        </Button>
        <p className="mt-5 rounded-md bg-blush-soft p-3 text-[11px] leading-5 text-subtle">
          Demo lock, not real security. The passcode is in the README. Proper sign-in comes with the database.
        </p>
        <Link href="/" className="mt-4 block text-center text-xs font-semibold text-rose-ink">
          ← Back to the shop
        </Link>
      </form>
    </main>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const orders = useAllOrders();
  const pending = orders.filter((order) => (order.status ?? 0) < 3 && !order.demo).length;
  return (
    <ul className="space-y-1">
      {nav.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold transition ${active ? "bg-blush text-rose-ink" : "text-muted hover:bg-blush-soft hover:text-ink"}`}
            >
              <Icon size={18} />
              <span className="flex-1">{label}</span>
              {href === "/admin/orders" && pending > 0 && <span className="rounded-full bg-rose px-2 py-0.5 text-[10px] font-bold text-white">{pending}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function SectionStatus() {
  const data = useShopData();
  return (
    <div className="space-y-1.5">
      {(Object.keys(sectionInfo) as SectionKey[]).map((key) => (
        <Link key={key} href="/admin/sections" className="flex items-center justify-between rounded px-3 py-1.5 text-xs text-muted hover:bg-blush-soft">
          {sectionInfo[key].label}
          <span className={`flex items-center gap-1.5 font-bold ${data.sections[key] ? "text-sage-ink" : "text-rose-ink"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${data.sections[key] ? "bg-sage-ink" : "bg-rose-ink"}`} />
            {data.sections[key] ? "On" : "Off"}
          </span>
        </Link>
      ))}
    </div>
  );
}

function ResetDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} label="Reset demo data" variant="top" className="rounded-lg p-6">
      <h2 className="display-font text-2xl font-bold text-ink">Reset demo data?</h2>
      <p className="mt-3 text-sm leading-6 text-muted">
        Products, offers, sections, delivery, add-ons, reviews and all page content go back to the original demo values, and the sample orders are recreated. Orders placed in this browser are kept. This can&apos;t be undone.
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            resetShopData();
            resetDemoOrders();
            onClose();
            toast("Demo data reset", "Everything is back to the original demo values.");
          }}
        >
          Reset everything
        </Button>
      </div>
    </Dialog>
  );
}

function Sidebar({ onNavigate, onReset }: { onNavigate?: () => void; onReset: () => void }) {
  return (
    <div className="flex h-full flex-col gap-8">
      <div>
        <Link href="/admin" onClick={onNavigate} aria-label="Phool Ghor admin home" className="inline-block">
          <BrandLogo className="h-16" />
        </Link>
        <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.16em] text-subtle">Shop admin</p>
      </div>
      <nav aria-label="Admin">
        <NavLinks onNavigate={onNavigate} />
      </nav>
      <div>
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-subtle">Sections</p>
        <SectionStatus />
      </div>
      <div className="mt-auto space-y-3">
        <p className="rounded-md bg-blush-soft p-3 text-[11px] leading-5 text-subtle">
          <strong className="text-ink">Demo mode.</strong> Changes are saved in this browser and show on the shop in this browser.
        </p>
        <button type="button" onClick={onReset} className="px-3 text-xs font-semibold text-subtle hover:text-rose-ink">
          Reset demo data…
        </button>
        <button type="button" onClick={() => adminSessionStore.set(false)} className="block px-3 text-xs font-semibold text-subtle hover:text-rose-ink">
          Lock admin
        </button>
      </div>
    </div>
  );
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const unlocked = adminSessionStore.use();
  const [menuOpen, setMenuOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  useEnsureDemoOrders();
  ordersStore.use(); // keep order counts live

  if (!hydrated) return <main className="min-h-screen bg-canvas" aria-busy="true" />;
  if (!unlocked) return <LockScreen />;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <aside className="fixed inset-y-0 left-0 hidden w-[250px] overflow-y-auto border-r border-line bg-paper p-6 lg:block">
        <Sidebar onReset={() => setResetOpen(true)} />
      </aside>
      <div className="lg:pl-[250px]">
        <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between gap-3 border-b border-line bg-paper/92 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open admin menu" className="rounded-full p-2 hover:bg-blush lg:hidden">
              <MenuIcon />
            </button>
            <span className="whitespace-nowrap rounded-full bg-sage px-3 py-1 text-[11px] font-bold text-sage-ink">Demo<span className="hidden sm:inline"> · saved in this browser</span></span>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link href="/" target="_blank" className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs font-bold text-rose-ink hover:bg-blush">
              View shop <ArrowRightIcon size={14} />
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-[1180px] px-4 py-8 sm:px-6 lg:py-10">{children}</main>
      </div>
      <Dialog open={menuOpen} onClose={() => setMenuOpen(false)} label="Admin menu" variant="left" className="p-6">
        <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="absolute right-4 top-4 rounded-full p-2 hover:bg-blush">
          <CloseIcon />
        </button>
        <Sidebar
          onNavigate={() => setMenuOpen(false)}
          onReset={() => {
            setMenuOpen(false);
            setResetOpen(true);
          }}
        />
      </Dialog>
      <ResetDialog open={resetOpen} onClose={() => setResetOpen(false)} />
      <Toaster />
    </div>
  );
}
