"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { useTeamRole } from "@/app/admin/team-role";
import ClosedPage from "@/components/closed-page";
import { useAuth } from "@/lib/auth";
import { useShopData } from "@/lib/shop-data";
import { roleAtLeast } from "@/lib/team";

const CHECK_EVERY_MS = 60_000;

/**
 * Keeps a page that is already open in step with the admin's switch: asks the server (at most once a
 * minute) when the visitor changes page or comes back to the tab, and also every minute while the
 * closed page is showing. Never on the checkout: a customer coming back from their bKash app must not
 * lose the form (the server refuses the order and tells them what to do).
 */
function FollowSwitch({ closed }: { closed: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const lastCheck = useRef(0);

  useEffect(() => {
    // The page was up to date when it loaded.
    if (lastCheck.current === 0) lastCheck.current = Date.now();
    const check = async () => {
      if (document.visibilityState !== "visible" || Date.now() - lastCheck.current < CHECK_EVERY_MS) return;
      if (!closed && pathname === "/checkout") return;
      lastCheck.current = Date.now();
      const status = await fetch("/api/shop/status", { cache: "no-store" })
        .then((response) => (response.ok ? (response.json() as Promise<{ closed?: boolean }>) : null))
        .catch(() => null);
      if (typeof status?.closed === "boolean" && status.closed !== closed) router.refresh();
    };
    void check();
    const onVisible = () => void check();
    document.addEventListener("visibilitychange", onVisible);
    const timer = closed ? window.setInterval(onVisible, CHECK_EVERY_MS) : undefined;
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, [closed, pathname, router]);
  return null;
}

/** The storefront, or the closed page while the shop is closed. The signed-in team still sees the shop. */
export default function ShopGate({ children }: { children: React.ReactNode }) {
  const closed = useShopData().closure.on;
  const { user } = useAuth();
  const role = useTeamRole(closed ? user : null);
  // On its own in <Suspense>: product and occasion pages can't be pre-built around usePathname().
  const follow = (
    <Suspense fallback={null}>
      <FollowSwitch closed={closed} />
    </Suspense>
  );

  if (!closed) return <>{follow}{children}</>;
  if (!role) return <>{follow}<ClosedPage /></>;
  return (
    <>
      {follow}
      <p className="bg-rose px-4 py-2 text-center text-xs font-semibold text-white">
        The shop is closed. Only your team can see these pages.
        {roleAtLeast(role, "admin") && (
          <>
            {" "}
            <Link href="/admin/open-close" className="whitespace-nowrap font-bold underline underline-offset-2">
              Open the shop
            </Link>
          </>
        )}
      </p>
      {children}
    </>
  );
}
