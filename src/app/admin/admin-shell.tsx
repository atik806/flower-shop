"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getMultiFactorResolver, multiFactor, sendPasswordResetEmail, signInWithEmailAndPassword, TotpMultiFactorGenerator, type MultiFactorError, type MultiFactorResolver } from "firebase/auth";
import { useEffect, useState } from "react";
import BrandLogo from "@/components/brand-logo";
import { Dialog } from "@/components/dialog";
import { ArrowRightIcon, BagIcon, ClockIcon, GiftIcon, HomeIcon, MenuIcon, PageIcon, PercentIcon, SearchIcon, StarIcon, TagIcon, TicketIcon, TruckIcon, CloseIcon, ShieldIcon, SnowflakeIcon, StoreIcon, MailIcon, UserIcon } from "@/components/icons";
import { Toaster } from "@/components/overlays";
import ThemeToggle from "@/components/theme-toggle";
import { signOut, useAuth } from "@/lib/auth";
import { auth } from "@/lib/firebase/client";
import { resetShopData, SAVE_ERROR_EVENT, sectionInfo, useShopData, type SectionKey } from "@/lib/shop-data";
import { toast } from "@/lib/shop-state";
import { roleAtLeast, roleInfo, type TeamRole } from "@/lib/team";
import { markTeamDevice } from "@/lib/team-device";
import { useAdminLiveData, useAllOrders } from "./admin-data";
import { RoleProvider, useCan, useRole, useTeamRole } from "./team-role";
import { Button, inputClass } from "./ui";

/** `needs`: the lowest role that can open the page. */
const nav: { href: string; label: string; icon: typeof ClockIcon; needs: TeamRole }[] = [
  { href: "/admin", label: "Overview", icon: ClockIcon, needs: "admin" },
  { href: "/admin/open-close", label: "Open / close shop", icon: StoreIcon, needs: "admin" },
  { href: "/admin/orders", label: "Orders", icon: BagIcon, needs: "staff" },
  { href: "/admin/products", label: "Products", icon: SearchIcon, needs: "admin" },
  { href: "/admin/offers", label: "Offers", icon: PercentIcon, needs: "admin" },
  { href: "/admin/coupons", label: "Coupons", icon: TicketIcon, needs: "admin" },
  { href: "/admin/messages", label: "Messages", icon: MailIcon, needs: "staff" },
  { href: "/admin/sections", label: "Sections & payments", icon: GiftIcon, needs: "admin" },
  { href: "/admin/delivery", label: "Delivery & add-ons", icon: TruckIcon, needs: "admin" },
  { href: "/admin/content", label: "Store content", icon: MenuIcon, needs: "admin" },
  { href: "/admin/theme", label: "Theme & season", icon: SnowflakeIcon, needs: "admin" },
  { href: "/admin/home", label: "Home page", icon: HomeIcon, needs: "admin" },
  { href: "/admin/product-page", label: "Product page", icon: TagIcon, needs: "admin" },
  { href: "/admin/reviews", label: "Reviews", icon: StarIcon, needs: "admin" },
  { href: "/admin/pages", label: "Info pages", icon: PageIcon, needs: "admin" },
  { href: "/admin/team", label: "Team", icon: UserIcon, needs: "owner" },
  { href: "/admin/security", label: "Security & activity", icon: ShieldIcon, needs: "staff" },
];

/** The lowest role that can open this page (pages missing from the menu: admins). */
const neededFor = (pathname: string) =>
  nav.find(({ href }) => href !== "/admin" && (pathname === href || pathname.startsWith(`${href}/`)))?.needs ?? "admin";

function SignInScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  // Second step, for an admin with an authenticator app set up.
  const [resolver, setResolver] = useState<MultiFactorResolver | null>(null);
  const [code, setCode] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNote("");
    try {
      if (resolver) {
        const hint = resolver.hints.find((h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID) ?? resolver.hints[0];
        await resolver.resolveSignIn(TotpMultiFactorGenerator.assertionForSignIn(hint.uid, code.replace(/\s/g, "")));
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      const errorCode = (err as { code?: string }).code ?? "";
      if (errorCode === "auth/multi-factor-auth-required") {
        setResolver(getMultiFactorResolver(auth, err as MultiFactorError));
        setPassword("");
      } else if (errorCode === "auth/too-many-requests") setError("Too many tries. Wait a few minutes, or reset your password.");
      else if (resolver) setError("That code didn't work. Use the newest code from your authenticator app.");
      else setError("That email and password don't match.");
    } finally {
      setBusy(false);
    }
  };

  if (resolver) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-5">
        <form onSubmit={submit} className="animate-rise w-full max-w-[380px] rounded-lg border border-line bg-surface p-8 shadow-[0_20px_60px_rgba(60,35,30,0.08)]">
          <BrandLogo variant="full" sizes="180px" className="mx-auto h-36" />
          <p className="mt-2 text-center text-[11px] font-bold uppercase tracking-[0.18em] text-subtle">2-step sign-in</p>
          <p className="mt-3 text-sm text-muted">Enter the 6-digit code from your authenticator app.</p>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            pattern="[0-9 ]{6,7}"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-label="Authenticator code"
            placeholder="123 456"
            className={`${inputClass} mt-6 text-center font-mono text-lg tracking-[0.3em]`}
          />
          {error && <p role="alert" className="mt-2 text-xs font-semibold text-rose-ink">{error}</p>}
          <Button type="submit" className="mt-5 w-full" disabled={busy}>
            {busy ? "Checking…" : "Verify"}
          </Button>
          <button type="button" onClick={() => { setResolver(null); setCode(""); setError(""); }} className="mt-3 block w-full text-center text-xs font-semibold text-subtle hover:text-rose-ink">
            ← Use a different account
          </button>
        </form>
      </main>
    );
  }

  const forgot = async () => {
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Type your admin email first, then tap “Forgot password”.");
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch {
      // Same message either way, so the form doesn't reveal which emails have accounts.
    }
    setNote("If that email has an admin account, a reset link is on its way.");
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <form onSubmit={submit} className="animate-rise w-full max-w-[380px] rounded-lg border border-line bg-surface p-8 shadow-[0_20px_60px_rgba(60,35,30,0.08)]">
        <BrandLogo variant="full" sizes="180px" className="mx-auto h-36" />
        <p className="mt-2 text-center text-[11px] font-bold uppercase tracking-[0.18em] text-subtle">Shop admin</p>
        <p className="mt-3 text-sm text-muted">Sign in to manage the shop.</p>
        <input
          type="email"
          autoComplete="username"
          autoFocus
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="Admin email"
          placeholder="Email"
          className={`${inputClass} mt-6`}
        />
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-label="Password"
          placeholder="Password"
          className={`${inputClass} mt-3`}
        />
        {error && <p role="alert" className="mt-2 text-xs font-semibold text-rose-ink">{error}</p>}
        {note && <p role="status" className="mt-2 text-xs font-semibold text-sage-ink">{note}</p>}
        <Button type="submit" className="mt-5 w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
        <button type="button" onClick={forgot} className="tap mt-3 block w-full text-center text-xs font-semibold text-subtle hover:text-rose-ink">
          Forgot password?
        </button>
        <Link href="/" className="tap mt-4 block text-center text-xs font-semibold text-rose-ink">
          ← Back to the shop
        </Link>
      </form>
    </main>
  );
}

function NotAdmin({ email }: { email: string | null }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="w-full max-w-[380px] rounded-lg border border-line bg-surface p-8 text-center">
        <h1 className="display-font text-2xl font-bold text-ink">No access to the admin</h1>
        <p className="mt-3 text-sm text-muted">{email ?? "This account"} can&apos;t open the shop admin. Ask the shop owner to add you under Team, or sign in with a different email.</p>
        <Button className="mt-6 w-full" onClick={() => void signOut()}>
          Sign out
        </Button>
        <Link href="/" className="tap mt-4 block text-xs font-semibold text-rose-ink">
          ← Back to the shop
        </Link>
      </div>
    </main>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const orders = useAllOrders();
  const role = useRole();
  const pending = orders.filter((order) => (order.status ?? 0) < 3).length;
  return (
    <ul className="space-y-1">
      {nav.filter((item) => roleAtLeast(role, item.needs)).map(({ href, label, icon: Icon }) => {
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
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onClose={onClose} label="Reset shop settings" variant="top" className="rounded-lg p-6">
      <h2 className="display-font text-2xl font-bold text-ink">Reset shop settings?</h2>
      <p className="mt-3 text-sm leading-6 text-muted">
        Products, offers, sections, delivery, add-ons, reviews and all page content go back to the original values on the live shop. Orders and coupons are kept, and a closed shop stays closed. This can&apos;t be undone.
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="danger"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await resetShopData();
              toast("Shop settings reset", "Everything is back to the original values.");
              onClose();
            } catch {
              toast("Couldn't reset", "Please try again.");
            } finally {
              setBusy(false);
            }
          }}
        >
          Reset everything
        </Button>
      </div>
    </Dialog>
  );
}

/** Nudge until the admin has an authenticator app set up. */
function MfaReminder({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  if (!user || multiFactor(user).enrolledFactors.length > 0) return null;
  return (
    <Link href="/admin/security" onClick={onNavigate} className="block rounded-md border border-rose/40 bg-blush p-3 text-[11px] leading-5 text-rose-ink">
      <strong>Turn on 2-step sign-in.</strong> Protect the shop if your password ever leaks.
    </Link>
  );
}

function Sidebar({ onNavigate, onReset }: { onNavigate?: () => void; onReset: () => void }) {
  const isAdmin = useCan("admin");
  const closed = useShopData().closure.on;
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
      {isAdmin && (
        <div>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-subtle">Sections</p>
          <SectionStatus />
        </div>
      )}
      <div className="mt-auto space-y-3">
        <MfaReminder onNavigate={onNavigate} />
        <p className="rounded-md bg-blush-soft p-3 text-[11px] leading-5 text-subtle">
          {closed ? (
            <><strong className="text-ink">Shop closed.</strong> Customers see the closed page. Changes you save show when you open again.</>
          ) : (
            <><strong className="text-ink">Live shop.</strong> Changes you save show on the website for every customer.</>
          )}
        </p>
        {isAdmin && (
          <button type="button" onClick={onReset} className="px-3 text-xs font-semibold text-subtle hover:text-rose-ink">
            Reset shop settings…
          </button>
        )}
        <button type="button" onClick={() => void signOut()} className="block px-3 text-xs font-semibold text-subtle hover:text-rose-ink">
          Sign out
        </button>
      </div>
    </div>
  );
}

/** Someone opened a page their role doesn't include. The overview just sends staff to the orders. */
function NoAccess() {
  const pathname = usePathname();
  const router = useRouter();
  const home = pathname === "/admin";
  useEffect(() => {
    if (home) router.replace("/admin/orders");
  }, [home, router]);
  if (home) return <div className="skeleton h-40 rounded-md" aria-busy="true" />;
  return (
    <div className="py-16 text-center">
      <h1 className="display-font text-2xl font-bold text-ink">This page isn&apos;t part of your access</h1>
      <p className="mt-3 text-sm text-muted">Ask the shop owner if you need it.</p>
      <Link href="/admin/orders" className="tap mt-6 inline-block text-sm font-semibold text-rose-ink">Go to orders →</Link>
    </div>
  );
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const role = useTeamRole(user);
  const closed = useShopData().closure.on;
  const [menuOpen, setMenuOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  useAdminLiveData(Boolean(role));

  // The team's own visits to the shop would drown out the customers in the visitor numbers.
  useEffect(() => {
    if (role) markTeamDevice();
  }, [role]);

  useEffect(() => {
    const onError = (event: Event) => toast("Couldn't save", (event as CustomEvent<string>).detail);
    window.addEventListener(SAVE_ERROR_EVENT, onError);
    return () => window.removeEventListener(SAVE_ERROR_EVENT, onError);
  }, []);

  if (user === undefined) return <main className="min-h-screen bg-canvas" aria-busy="true" />;
  if (!user) return <SignInScreen />;
  if (role === undefined) return <main className="min-h-screen bg-canvas" aria-busy="true" />;
  if (!role) return <NotAdmin email={user.email} />;

  return (
    <RoleProvider value={role}>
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
            {closed && (
              <Link href={roleAtLeast(role, "admin") ? "/admin/open-close" : "/admin/orders"} className="whitespace-nowrap rounded-full bg-rose px-3 py-1 text-[11px] font-bold text-white">
                Shop closed
              </Link>
            )}
            <span className={`${closed ? "hidden md:inline" : ""} whitespace-nowrap rounded-full bg-sage px-3 py-1 text-[11px] font-bold text-sage-ink`}>{closed ? "Team" : "Live"}<span className="hidden sm:inline"> · {user.email} · {roleInfo[role].label}</span></span>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link href="/" target="_blank" className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs font-bold text-rose-ink hover:bg-blush">
              View shop <ArrowRightIcon size={14} />
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-[1180px] px-4 py-8 sm:px-6 lg:py-10">{roleAtLeast(role, neededFor(pathname)) ? children : <NoAccess />}</main>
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
    </RoleProvider>
  );
}
