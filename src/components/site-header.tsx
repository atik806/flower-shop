"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, Suspense } from "react";
import BrandLogo from "@/components/brand-logo";
import { CutoffNotice } from "@/components/cutoff";
import { Dialog } from "@/components/dialog";
import { useAuth } from "@/lib/auth";
import { BagIcon, ChevronDownIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "@/components/icons";
import ThemeToggle from "@/components/theme-toggle";
import { formatPrice } from "@/lib/addons";
import { formatClock } from "@/lib/delivery";
import { colourPath, landingPath, openLandings, typePath } from "@/lib/landing";
import { enabledOccasions, fromPricingOf, hasStockedType, stockedColours, stockedTypes, visibleProducts, searchProducts, useShopData, type ShopData } from "@/lib/shop-data";
import { cartCount, cartOpenStore, cartStore, wishlistStore } from "@/lib/shop-state";

type Menu = {
  label: string;
  href: string;
  columns?: { title: string; links: { label: string; href: string }[] }[];
  feature?: { title: string; text: string; href: string; image: string };
};

/** The flower pages, then any other flower type in stock that has no page of its own. */
const flowerLinks = (data: ShopData) => {
  const pages = openLandings(data).filter((landing) => landing.group === "flower");
  return [
    ...pages.map((landing) => ({ label: landing.label, href: landingPath(landing) })),
    ...stockedTypes(data).filter((type) => type.slug !== "plants" && !pages.some((landing) => landing.type === type.slug)).map((type) => ({ label: type.label, href: typePath(type.slug, data) })),
  ];
};

function buildMenus(data: ShopData): Menu[] {
  const cutoff = formatClock(data.delivery.cutoffMinutes);
  // A photo of something the shop really sells (the old stock photo is only a fallback).
  const featureImage = visibleProducts(data).find((product) => product.sameDay)?.images[0] ?? "/products/crimson-promise.jpg";
  const occasionLinks = enabledOccasions(data).map((o) => ({ label: o.label, href: `/occasions/${o.slug}` }));
  const menus: Menu[] = [
    {
      label: "Occasions",
      href: "/shop",
      columns: [{ title: "Send flowers for", links: occasionLinks }],
      feature: data.delivery.slots.some((slot) => slot.id === "midnight" && slot.enabled)
        ? { title: "Midnight surprise", text: "Delivered between 11:30 pm and 12:30 am, anywhere in Dhaka city.", href: "/occasions/anniversary", image: "/products/golden-hour-roses.jpg" }
        : { title: "Just because", text: "No reason needed. Our florists' seasonal picks.", href: "/occasions/just-because", image: "/products/garden-party.jpg" },
    },
    {
      label: "Flowers",
      href: "/shop",
      columns: [
        { title: "By flower", links: flowerLinks(data) },
        { title: "By colour", links: stockedColours(data).filter((c) => ["red", "pink", "white", "yellow"].includes(c.slug)).map((c) => ({ label: `${c.label} flowers`, href: colourPath(c.slug, data) })) },
      ].filter((column) => column.links.length > 0),
      feature: { title: "Same-day picks", text: `Order by ${cutoff} and it arrives today.`, href: "/shop?sameDay=1", image: featureImage },
    },
  ];
  // Every occasion switched off: an "Occasions" menu would open onto an empty column.
  if (occasionLinks.length === 0) menus.shift();
  if (hasStockedType("plants", data)) menus.push({ label: "Plants", href: "/shop?type=plants" });
  menus.push({ label: "Track order", href: "/track" });
  return menus;
}

function MegaMenu({ menu, onNavigate }: { menu: Menu; onNavigate: () => void }) {
  if (!menu.columns) return null;
  return (
    <div className="animate-drop absolute left-1/2 top-full z-50 w-[min(760px,92vw)] -translate-x-1/2 pt-3">
      <div className="grid grid-cols-[1fr_1fr_1.1fr] gap-8 rounded-lg border border-line bg-surface p-7 shadow-[0_24px_60px_rgba(60,35,30,0.14)]">
        {menu.columns.map((column) => (
          <div key={column.title}>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-ink">{column.title}</p>
            <ul className="mt-4 space-y-2.5">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} onClick={onNavigate} className="link-grow text-sm text-ink hover:text-rose-ink">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {menu.columns.length === 1 && <div />}
        {menu.feature && (
          <Link href={menu.feature.href} onClick={onNavigate} className="group relative overflow-hidden rounded-md">
            <Image src={menu.feature.image} alt="" fill sizes="260px" className="object-cover transition duration-700 group-hover:scale-105" />
            <div className="image-overlay absolute inset-0" />
            <div className="absolute bottom-0 p-4 text-white">
              <p className="display-font text-lg font-semibold">{menu.feature.title}</p>
              <p className="mt-1 text-xs text-white/85">{menu.feature.text}</p>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
}

function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const data = useShopData();
  const results = useMemo(() => (query.trim() ? searchProducts(query, data).slice(0, 5) : []), [query, data]);
  const popular = ["Red roses", "Birthday", "Orchids", "Sympathy", ...(data.sections.plants ? ["Plants"] : [])];
  const go = (href: string) => {
    onClose();
    setQuery("");
    router.push(href);
  };
  return (
    <Dialog open={open} onClose={onClose} label="Search" variant="top" className="rounded-lg p-5 sm:p-7">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          go(`/shop?q=${encodeURIComponent(query.trim())}`);
        }}
        className="flex items-center gap-3 border-b border-line-strong pb-3"
      >
        <SearchIcon className="text-rose-ink" />
        <input data-autofocus value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search flowers and gifts" placeholder="Search roses, birthday, orchids, lilies…" className="w-full bg-transparent text-lg text-ink outline-none" />
        <button type="button" onClick={onClose} aria-label="Close search" className="rounded-full p-1.5 text-muted hover:bg-blush">
          <CloseIcon />
        </button>
      </form>
      {results.length > 0 ? (
        <ul className="mt-4 divide-y divide-line">
          {results.map((product, index) => (
            <li key={product.slug} className="animate-rise" style={{ animationDelay: `${index * 40}ms`, animationDuration: "400ms" }}>
              <button onClick={() => go(`/product/${product.slug}`)} className="flex w-full items-center gap-4 py-3 text-left hover:bg-blush-soft">
                <Image src={product.images[0]} alt="" width={48} height={56} className="h-14 w-12 rounded object-cover" />
                <span className="flex-1">
                  <span className="display-font block font-semibold text-ink">{product.name}</span>
                  <span className="text-xs text-subtle">{product.tagline}</span>
                </span>
                <span className="text-sm font-bold text-ink">{data.sizeChoice && product.sizes.length > 1 && "from "}{formatPrice(fromPricingOf(product, data).price)}</span>
              </button>
            </li>
          ))}
          <li>
            <button onClick={() => go(`/shop?q=${encodeURIComponent(query.trim())}`)} className="pt-3 text-xs font-bold uppercase tracking-widest text-rose-ink">
              See all results →
            </button>
          </li>
        </ul>
      ) : (
        <div className="mt-5">
          <p className="text-xs text-subtle">{query.trim() ? "No matches yet. Try “rose”, “orchid” or “lily”." : "Popular searches"}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {popular.map((term) => (
              <button key={term} type="button" onClick={() => setQuery(term)} className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-muted hover:border-rose-ink hover:text-rose-ink">
                {term}
              </button>
            ))}
          </div>
        </div>
      )}
    </Dialog>
  );
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const data = useShopData();
  const shopLinks = [
    ["All flowers", "/shop"],
    ["Same-day delivery", "/shop?sameDay=1"],
    ...(hasStockedType("plants", data) ? [["Plants", "/shop?type=plants"]] : []),
  ];
  return (
    <Dialog open={open} onClose={onClose} label="Menu" variant="left" className="p-6">
      <div className="flex items-center justify-between">
        <Link href="/" onClick={onClose} aria-label="Phool Ghor home">
          <BrandLogo className="h-14" />
        </Link>
        <button onClick={onClose} aria-label="Close menu" className="rounded-full p-2 hover:bg-blush">
          <CloseIcon />
        </button>
      </div>
      <nav aria-label="Mobile" className="mt-8 space-y-7">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-ink">Shop</p>
          <ul className="mt-3 space-y-1">
            {shopLinks.map(([label, href]) => (
              <li key={href}>
                <Link onClick={onClose} href={href} className="block py-2 text-lg text-ink">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {flowerLinks(data).length > 0 && (
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-ink">By flower</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-4">
            {flowerLinks(data).map(({ label, href }) => (
              <li key={href}>
                <Link onClick={onClose} href={href} className="block py-2 text-sm text-muted">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        )}
        {enabledOccasions(data).length > 0 && (
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-ink">Occasions</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-4">
            {enabledOccasions(data).map((o) => (
              <li key={o.slug}>
                <Link onClick={onClose} href={`/occasions/${o.slug}`} className="block py-2 text-sm text-muted">
                  {o.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        )}
        <div className="space-y-1 border-t border-line pt-5 text-sm text-muted">
          {[["Track your order", "/track"], ["Delivery information", "/delivery"], ["Flower care", "/care"], ["Help & FAQ", "/faq"], ["Contact us", "/contact"]].map(([label, href]) => (
            <Link key={href} onClick={onClose} href={href} className="block py-1.5">
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </Dialog>
  );
}

function HeaderInner({ pathname }: { pathname: string }) {
  const data = useShopData();
  const menus = useMemo(() => buildMenus(data), [data]);
  const cart = cartStore.use();
  const wishlist = wishlistStore.use();
  const { user } = useAuth();
  const count = cartCount(cart);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "/" && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") setOpenMenu(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const iconButton = "relative flex h-10 min-w-10 items-center justify-center gap-2 rounded-full px-2 text-sm text-ink hover:bg-blush hover:text-rose-ink";

  return (
    <>
    <header className={`sticky top-0 z-40 border-b transition-[box-shadow,background-color] duration-300 ${scrolled ? "border-line bg-paper/92 shadow-[0_8px_30px_rgba(60,35,30,0.07)] backdrop-blur-md" : "border-transparent bg-paper"}`}>
      <div className="bg-bark px-4 py-2 text-center text-[11px] font-semibold tracking-[0.06em] text-on-bark">
        <CutoffNotice />
        {data.content.announcement.trim() && (
          <span className="hidden md:inline">
            <span className="mx-3 text-on-bark-accent">•</span>
            {data.content.announcement}
          </span>
        )}
        {data.theme.winter.on && data.theme.winter.banner.trim() && (
          <span className="hidden lg:inline">
            <span className="mx-3 text-on-bark-accent" aria-hidden="true">❄</span>
            {data.theme.winter.banner}
          </span>
        )}
      </div>
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-3 py-2 sm:px-5 lg:px-8">
        <div className="flex min-w-0 items-center gap-0.5 sm:gap-1">
          <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className={`${iconButton} lg:hidden`}>
            <MenuIcon />
          </button>
          <Link href="/" aria-label="Phool Ghor home" className="press -my-1 ml-0.5 rounded-md">
            <BrandLogo priority className="h-[50px] sm:h-[58px] lg:h-[64px]" />
          </Link>
        </div>
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex" onMouseLeave={() => (closeTimer.current = window.setTimeout(() => setOpenMenu(null), 120))}>
          {menus.map((menu) => {
            const active = menu.href !== "/shop" && pathname.startsWith(menu.href.split("?")[0]) && menu.href.split("?")[0] !== "/shop";
            return (
              <div
                key={menu.label}
                className="relative"
                onMouseEnter={() => {
                  window.clearTimeout(closeTimer.current);
                  setOpenMenu(menu.columns ? menu.label : null);
                }}
              >
                {menu.columns ? (
                  <button
                    type="button"
                    aria-expanded={openMenu === menu.label}
                    onClick={() => setOpenMenu((current) => (current === menu.label ? null : menu.label))}
                    className={`flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-semibold ${openMenu === menu.label ? "bg-blush text-rose-ink" : "text-muted hover:text-rose-ink"}`}
                  >
                    {menu.label}
                    <ChevronDownIcon size={14} className={`transition-transform duration-300 ${openMenu === menu.label ? "rotate-180" : ""}`} />
                  </button>
                ) : (
                  <Link href={menu.href} aria-current={active ? "page" : undefined} className={`block rounded-full px-4 py-2 text-[13px] font-semibold ${active ? "text-rose-ink" : "text-muted hover:text-rose-ink"}`}>
                    {menu.label}
                  </Link>
                )}
                {openMenu === menu.label && <MegaMenu menu={menu} onNavigate={() => setOpenMenu(null)} />}
              </div>
            );
          })}
        </nav>
        <div className="flex items-center gap-0.5 sm:gap-1">
          <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search (press /)" title="Search (press /)" className={iconButton}>
            <SearchIcon />
          </button>
          <Link href="/account" aria-label={user ? "Your account (signed in)" : "Your account"} title={user ? (user.email ?? "Account") : "Account"} className={`${iconButton} relative hidden sm:flex`}>
            {user?.photoURL ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.photoURL} alt="" width={24} height={24} referrerPolicy="no-referrer" className="h-6 w-6 rounded-full object-cover" />
            ) : (
              <UserIcon />
            )}
          </Link>
          <Link href="/account#wishlist" aria-label={`Wishlist, ${wishlist.length} saved`} title="Wishlist" className={`${iconButton} hidden sm:flex`}>
            <HeartIcon />
            {wishlist.length > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose px-1 text-[9px] font-bold text-white">{wishlist.length}</span>}
          </Link>
          <ThemeToggle />
          <button
            type="button"
            data-basket-target
            onClick={() => cartOpenStore.set(true)}
            aria-label={`Open basket, ${count} ${count === 1 ? "item" : "items"}`}
            className="press relative ml-1 flex h-10 items-center gap-2 rounded-full bg-rose px-3.5 text-sm font-semibold text-white hover:bg-rose-dark sm:px-4"
          >
            <BagIcon size={19} />
            <span className="hidden sm:inline">Basket</span>
            {count > 0 && (
              <span key={count} className="animate-pop absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-paper ring-2 ring-paper">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
    <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  );
}

function HeaderWithPath() {
  return <HeaderInner pathname={usePathname()} />;
}

/** The current path only highlights the active menu; the static shell renders without it. */
export default function SiteHeader() {
  return (
    <Suspense fallback={<HeaderInner pathname="" />}>
      <HeaderWithPath />
    </Suspense>
  );
}
