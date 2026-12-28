"use client";

import Link from "next/link";
import { ChevronRightIcon } from "@/components/icons";
import { Reveal } from "@/components/motion";
import ProductCard from "@/components/product-card";
import { typeLabel } from "@/lib/catalog";
import { landingPath, landingsOf, typePath } from "@/lib/landing";
import { findProduct, isListed, relatedFrom, sectionForType, sectionInfo, useShopData } from "@/lib/shop-data";
import { useHydrated } from "@/lib/store";
import ProductDetail from "./product-detail";

/**
 * Client part of the product page: reads the live (admin-edited) product.
 * Handles products added in the admin, hidden products and switched-off sections.
 */
export default function ProductShell({ slug, children }: { slug: string; children?: React.ReactNode }) {
  const data = useShopData();
  const hydrated = useHydrated();
  const product = findProduct(slug, data);

  // Admin-added products only exist in the browser, so wait for it before saying "not found".
  if (!product && !hydrated) return <div className="skeleton mx-auto mt-6 aspect-[4/5] max-w-[560px] rounded-lg" aria-busy="true" />;

  if (!product || !isListed(product, data)) {
    const section = product ? sectionForType(product.type) : undefined;
    const sectionOff = product && section && !data.sections[section];
    const base = product ?? data.products[0];
    const suggestions = base ? relatedFrom(base, data, 4) : [];
    return (
      <div className="pb-10 pt-10 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">{product ? "Not available" : "Not found"}</p>
        <h1 className="display-font mt-3 text-4xl font-bold text-ink">
          {sectionOff ? `${sectionInfo[section!].label} are taking a break` : product ? `${product.name} isn't available right now` : "We couldn't find that arrangement"}
        </h1>
        <p className="mx-auto mt-3 max-w-[460px] text-sm text-muted">Our florists have plenty of other fresh arrangements ready to send today.</p>
        <Link href="/shop" className="press mt-8 inline-block bg-rose px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-rose-dark">
          Browse the shop
        </Link>
        {suggestions.length > 0 && (
          <div className="mt-16 grid grid-cols-2 gap-x-4 gap-y-10 text-left sm:gap-x-6 lg:grid-cols-4">
            {suggestions.map((item) => (
              <ProductCard key={item.slug} product={item} />
            ))}
          </div>
        )}
      </div>
    );
  }

  const related = relatedFrom(product, data);
  const categories = landingsOf(product, data);
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-subtle">
        <Link href="/" className="tap hover:text-rose-ink">Home</Link>
        <ChevronRightIcon size={12} />
        <Link href={typePath(product.type, data)} className="tap hover:text-rose-ink">{typeLabel(product.type)}</Link>
        <ChevronRightIcon size={12} />
        <span aria-current="page" className="text-ink">{product.name}</span>
      </nav>
      <ProductDetail slug={slug} />
      {children}
      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-24">
          <Reveal>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">You may also like</p>
            <h2 id="related-heading" className="display-font mt-2 text-3xl font-bold text-ink">More to love</h2>
          </Reveal>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {related.map((item, index) => (
              <Reveal key={item.slug} delay={index * 70}>
                <ProductCard product={item} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
      {categories.length > 0 && (
        <nav aria-label="Similar flowers" className="mt-14 border-t border-line pt-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">See more like this</p>
          <ul className="mt-4 flex flex-wrap gap-3">
            {categories.map((landing) => (
              <li key={landing.slug}>
                <Link href={landingPath(landing)} className="press block rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:border-rose-ink hover:text-rose-ink">
                  {landing.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
