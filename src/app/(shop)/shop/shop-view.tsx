"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState, useTransition } from "react";
import { Dialog } from "@/components/dialog";
import { CloseIcon, FilterIcon, SearchIcon } from "@/components/icons";
import ProductCard from "@/components/product-card";
import { fromPricing, type Offer } from "@/lib/offers";
import { colours, matchesQuery, productTypes, type OccasionSlug, type Product } from "@/lib/catalog";
import { formatClock } from "@/lib/delivery";
import { enabledOccasions, forSale, hasStockedType, stockedColours, stockedTypes, isTypeEnabled, sectionForType, sectionInfo, useShopData, visibleProducts, allOccasions, type ShopData } from "@/lib/shop-data";

const sorts = [
  { id: "popular", label: "Most popular" },
  { id: "rating", label: "Top rated" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
] as const;

const priceBands = [
  { id: "u2000", label: "Under ৳2,000", test: (p: number) => p < 2000 },
  { id: "2000-3500", label: "৳2,000 – ৳3,500", test: (p: number) => p >= 2000 && p <= 3500 },
  { id: "o3500", label: "Over ৳3,500", test: (p: number) => p > 3500 },
];

type Filters = { q: string; type: string[]; occasion: string[]; colour: string[]; price: string; sameDay: boolean; sort: string };

function readFilters(params: URLSearchParams): Filters {
  const list = (key: string) => params.get(key)?.split(",").filter(Boolean) ?? [];
  return {
    q: params.get("q") ?? params.get("search") ?? "",
    // Ignore types that no longer exist (e.g. old "combos" links), so they show all flowers.
    type: list("type").filter((t) => productTypes.some((item) => item.slug === t)),
    occasion: list("occasion"),
    colour: list("colour"),
    price: params.get("price") ?? "",
    sameDay: params.get("sameDay") === "1",
    sort: params.get("sort") ?? "popular",
  };
}

function applyFilters(all: Product[], f: Filters, offers: Offer[], sizeChoice: boolean) {
  const fromPrice = (p: Product) => fromPricing(forSale(p, { sizeChoice }), offers).price;
  const band = priceBands.find((b) => b.id === f.price);
  const result = all.filter(
    (p) =>
      matchesQuery(p, f.q) &&
      (f.type.length === 0 || f.type.includes(p.type)) &&
      (f.occasion.length === 0 || p.occasions.some((o) => f.occasion.includes(o))) &&
      (f.colour.length === 0 || p.colours.some((c) => f.colour.includes(c))) &&
      (!band || band.test(fromPrice(p))) &&
      (!f.sameDay || p.sameDay),
  );
  const sorters: Record<string, (a: Product, b: Product) => number> = {
    popular: (a, b) => b.popularity - a.popularity,
    rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
    "price-asc": (a, b) => fromPrice(a) - fromPrice(b),
    "price-desc": (a, b) => fromPrice(b) - fromPrice(a),
  };
  return result.sort(sorters[f.sort] ?? sorters.popular);
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={`press flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${active ? "border-rose bg-rose text-white" : "border-line bg-surface text-muted hover:border-rose-ink hover:text-rose-ink"}`}>
      {children}
    </button>
  );
}

function FilterPanel({ filters, toggle, set, data, lockedOccasion }: { filters: Filters; toggle: (key: "type" | "occasion" | "colour", value: string) => void; set: (patch: Partial<Filters>) => void; data: ShopData; lockedOccasion?: string }) {
  return (
    <div className="space-y-8">
      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md bg-sage px-4 py-3">
        <span>
          <span className="block text-sm font-bold text-sage-ink">Same-day delivery</span>
          <span className="block text-[11px] text-sage-muted">Order by {formatClock(data.delivery.cutoffMinutes)}, arrives today</span>
        </span>
        <input type="checkbox" checked={filters.sameDay} onChange={(e) => set({ sameDay: e.target.checked })} className="h-5 w-5 accent-[var(--sage-ink)]" />
      </label>
      {stockedTypes(data).length > 0 && (
      <fieldset>
        <legend className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-ink">Flower type</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {stockedTypes(data).map((t) => (
            <Chip key={t.slug} active={filters.type.includes(t.slug)} onClick={() => toggle("type", t.slug)}>
              {t.label}
            </Chip>
          ))}
        </div>
      </fieldset>
      )}
      {!lockedOccasion && enabledOccasions(data).length > 0 && (
      <fieldset>
        <legend className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-ink">Occasion</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {enabledOccasions(data).map((o) => (
            <Chip key={o.slug} active={filters.occasion.includes(o.slug)} onClick={() => toggle("occasion", o.slug)}>
              {o.label}
            </Chip>
          ))}
        </div>
      </fieldset>
      )}
      {stockedColours(data).length > 0 && (
      <fieldset>
        <legend className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-ink">Colour</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {stockedColours(data).map((c) => (
            <Chip key={c.slug} active={filters.colour.includes(c.slug)} onClick={() => toggle("colour", c.slug)}>
              <span className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10" style={{ background: c.swatch }} />
              {c.label}
            </Chip>
          ))}
        </div>
      </fieldset>
      )}
      <fieldset>
        <legend className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-ink">Price</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {priceBands.map((b) => (
            <Chip key={b.id} active={filters.price === b.id} onClick={() => set({ price: filters.price === b.id ? "" : b.id })}>
              {b.label}
            </Chip>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

type ShopViewProps = { title?: string; intro?: string; lockedOccasion?: string };

/**
 * The catalogue. Filters come from the address, which isn't known when the page is pre-rendered, so
 * the unfiltered catalogue is what goes into the HTML: search engines (and slow phones) get the
 * heading and every product straight away instead of an empty skeleton.
 */
export default function ShopView(props: ShopViewProps) {
  return (
    <Suspense fallback={<Catalogue {...props} query="" />}>
      <FilteredCatalogue {...props} />
    </Suspense>
  );
}

function FilteredCatalogue(props: ShopViewProps) {
  return <Catalogue {...props} query={useSearchParams().toString()} />;
}

function Catalogue({ title, intro, lockedOccasion, query: search }: ShopViewProps & { query: string }) {
  // The first set of products is already on screen from the HTML, so only later changes animate in.
  const [firstSearch] = useState(search);
  const [moved, setMoved] = useState(false);
  if (!moved && search !== firstSearch) setMoved(true);
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);
  const filters = useMemo(() => readFilters(new URLSearchParams(search)), [search]);
  const [query, setQuery] = useState(filters.q);
  const [lastQ, setLastQ] = useState(filters.q);
  if (filters.q !== lastQ) {
    // URL changed from outside (header search): sync the input.
    setLastQ(filters.q);
    setQuery(filters.q);
  }

  const data = useShopData();
  const products = useMemo(
    () => visibleProducts(data).filter((p) => !lockedOccasion || p.occasions.includes(lockedOccasion as Product["occasions"][number])),
    [data, lockedOccasion],
  );
  const closedTypes = filters.type.filter((t) => !isTypeEnabled(t as Product["type"], data));
  const liveOccasion = lockedOccasion ? allOccasions(data).find((o) => o.slug === (lockedOccasion as OccasionSlug)) : undefined;
  if (liveOccasion) {
    title = `${liveOccasion.label} flowers`;
    intro = liveOccasion.intro;
  }
  const occasionClosed = !!lockedOccasion && !data.occasions[lockedOccasion as Product["occasions"][number]];
  const results = useMemo(() => applyFilters(products, { ...filters, occasion: lockedOccasion ? [] : filters.occasion }, data.offers, data.sizeChoice), [products, filters, lockedOccasion, data.offers, data.sizeChoice]);

  const write = (next: Filters) => {
    const sp = new URLSearchParams();
    if (next.q) sp.set("q", next.q);
    if (next.type.length) sp.set("type", next.type.join(","));
    if (next.occasion.length) sp.set("occasion", next.occasion.join(","));
    if (next.colour.length) sp.set("colour", next.colour.join(","));
    if (next.price) sp.set("price", next.price);
    if (next.sameDay) sp.set("sameDay", "1");
    if (next.sort !== "popular") sp.set("sort", next.sort);
    const qs = sp.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };
  const set = (patch: Partial<Filters>) => write({ ...filters, ...patch });
  const toggle = (key: "type" | "occasion" | "colour", value: string) =>
    set({ [key]: filters[key].includes(value) ? filters[key].filter((v) => v !== value) : [...filters[key], value] });

  const activeCount = filters.type.length + (lockedOccasion ? 0 : filters.occasion.length) + filters.colour.length + (filters.price ? 1 : 0) + (filters.sameDay ? 1 : 0);
  const clearAll = () => write({ q: "", type: [], occasion: [], colour: [], price: "", sameDay: false, sort: filters.sort });

  const activeLabels = [
    ...filters.type.map((v) => ({ label: productTypes.find((t) => t.slug === v)?.label ?? v, remove: () => toggle("type", v) })),
    ...(lockedOccasion ? [] : filters.occasion.map((v) => ({ label: allOccasions(data).find((o) => o.slug === v)?.label ?? v, remove: () => toggle("occasion", v) }))),
    ...filters.colour.map((v) => ({ label: colours.find((c) => c.slug === v)?.label ?? v, remove: () => toggle("colour", v) })),
    ...(filters.price ? [{ label: priceBands.find((b) => b.id === filters.price)?.label ?? "", remove: () => set({ price: "" }) }] : []),
    ...(filters.sameDay ? [{ label: "Same-day", remove: () => set({ sameDay: false }) }] : []),
  ];

  const typeHeading = filters.type.length === 1 ? productTypes.find((t) => t.slug === filters.type[0]) : undefined;

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-20 pt-10 lg:px-8">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">{lockedOccasion ? "Occasion" : "The collection"}</p>
          <h1 className="display-font mt-2 text-4xl font-bold tracking-[-0.03em] text-ink sm:text-5xl">{title ?? typeHeading?.label ?? (filters.q ? `Results for “${filters.q}”` : "All flowers")}</h1>
          <p className="mt-3 max-w-[520px] text-sm leading-6 text-muted">{intro ?? typeHeading?.blurb ?? `Fresh hand-tied bouquets${hasStockedType("plants", data) ? " and plants" : ""}, delivered the same day across Dhaka.`}</p>
        </div>
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            set({ q: query.trim() });
          }}
          className="flex w-full items-center gap-3 border-b border-line-strong pb-2 md:max-w-[320px]"
        >
          <SearchIcon size={18} className="text-rose-ink" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} onBlur={() => query.trim() !== filters.q && set({ q: query.trim() })} aria-label="Search the collection" placeholder="Search roses, orchids, lilies…" className="w-full bg-transparent text-sm text-ink outline-none" />
          {filters.q && (
            <button type="button" aria-label="Clear search" onClick={() => { setQuery(""); set({ q: "" }); }} className="text-muted hover:text-rose-ink">
              <CloseIcon size={16} />
            </button>
          )}
        </form>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-32">
            <div className="mb-6 flex items-center justify-between">
              <p className="text-sm font-bold text-ink">Filters</p>
              {activeCount > 0 && <button onClick={clearAll} className="text-xs font-semibold text-rose-ink">Clear all</button>}
            </div>
            <FilterPanel filters={filters} toggle={toggle} set={set} data={data} lockedOccasion={lockedOccasion} />
          </div>
        </aside>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setSheetOpen(true)} className="press flex items-center gap-2 rounded-full border border-line px-4 py-2 text-xs font-bold text-ink lg:hidden">
                <FilterIcon size={16} /> Filters{activeCount > 0 && <span className="rounded-full bg-rose px-1.5 text-[10px] text-white">{activeCount}</span>}
              </button>
              <p aria-live="polite" className="text-sm text-muted">
                <span key={results.length} className="animate-tick inline-block font-bold text-ink">{results.length}</span> {results.length === 1 ? "arrangement" : "arrangements"}
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs text-muted">
              Sort by
              <select value={filters.sort} onChange={(e) => set({ sort: e.target.value })} className="rounded-full border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink outline-none">
                {sorts.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </label>
          </div>
          {activeLabels.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {activeLabels.map((item) => (
                <button key={item.label} onClick={item.remove} className="animate-drop flex items-center gap-1.5 rounded-full bg-blush px-3 py-1.5 text-xs font-semibold text-rose-ink">
                  {item.label} <CloseIcon size={12} />
                </button>
              ))}
            </div>
          )}

          {results.length > 0 ? (
            <div key={search} className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 xl:grid-cols-3">
              {results.map((product, index) => (
                <div key={product.slug} className={moved ? "animate-rise" : undefined} style={moved ? { animationDelay: `${Math.min(index, 8) * 55}ms`, animationDuration: "650ms" } : undefined}>
                  <ProductCard product={product} priority={index < 3} />
                </div>
              ))}
            </div>
          ) : (
            <div className="animate-fade py-24 text-center">
              {closedTypes.length > 0 || occasionClosed ? (
                <>
                  <p className="display-font text-2xl font-semibold text-ink">
                    {occasionClosed ? "This collection is taking a break" : `${sectionInfo[sectionForType(closedTypes[0] as Product["type"]) ?? "plants"].label} are not available right now`}
                  </p>
                  <p className="mt-2 text-sm text-muted">Have a look at our fresh flowers instead. Same-day delivery across Dhaka.</p>
                </>
              ) : (
                <>
                  <p className="display-font text-2xl font-semibold text-ink">Nothing matches just yet</p>
                  <p className="mt-2 text-sm text-muted">Try fewer filters, or search for “rose”, “orchid” or another flower.</p>
                </>
              )}
              <button onClick={clearAll} className="press mt-6 bg-rose px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white">Clear filters</button>
            </div>
          )}
        </div>
      </div>

      <Dialog open={sheetOpen} onClose={() => setSheetOpen(false)} label="Filters" variant="bottom" className="p-6">
        <div className="mb-6 flex items-center justify-between">
          <p className="display-font text-2xl font-bold text-ink">Filters</p>
          <button onClick={() => setSheetOpen(false)} aria-label="Close filters" className="rounded-full p-2 hover:bg-blush"><CloseIcon /></button>
        </div>
        <FilterPanel filters={filters} toggle={toggle} set={set} data={data} lockedOccasion={lockedOccasion} />
        <div className="sticky bottom-0 -mx-6 mt-8 grid grid-cols-2 gap-3 border-t border-line bg-paper px-6 pt-4">
          <button onClick={clearAll} className="border border-line-strong py-3.5 text-xs font-bold uppercase tracking-widest text-ink">Clear</button>
          <button onClick={() => setSheetOpen(false)} className="bg-rose py-3.5 text-xs font-bold uppercase tracking-widest text-white">Show {results.length}</button>
        </div>
      </Dialog>
    </div>
  );
}

export function ShopSkeleton() {
  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-20 pt-10 lg:px-8" aria-busy="true">
      <div className="skeleton h-4 w-32 rounded" />
      <div className="skeleton mt-4 h-12 w-80 max-w-full rounded" />
      <div className="mt-12 grid grid-cols-2 gap-6 lg:ml-[290px] xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i}>
            <div className="skeleton aspect-[4/5] rounded-md" />
            <div className="skeleton mt-4 h-4 w-2/3 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
