import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JsonLd from "@/components/json-ld";
import { products as seedProducts, typeLabel } from "@/lib/catalog";
import { landings, openLandings, landingPath } from "@/lib/landing";
import { breadcrumbLd, linkableImages, pageMeta, productDescription, productLd } from "@/lib/seo";
import { getLiveProduct, getShopDataRaw } from "@/lib/shop-data.server";
import { findProduct, normalize, visibleProducts } from "@/lib/shop-model";
import ProductReviews from "./product-reviews";
import ProductShell from "./product-shell";

/**
 * The page is sent complete, not as a loading skeleton that a script fills in: search engines and link
 * previews that don't run scripts then see the text.
 */
export const instant = false;

/** Builds the pages of the products on sale now; ones added later are built on their first visit. */
export async function generateStaticParams() {
  const listed = visibleProducts(normalize(await getShopDataRaw()));
  // Next needs at least one address here, even if the shop is empty.
  return (listed.length > 0 ? listed : seedProducts.slice(0, 1)).map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const live = await getLiveProduct(slug);
  if (!live) return { title: "Product not found", robots: { index: false } };
  const { product, prices } = live;
  const lowest = prices.reduce((low, next) => (next.price < low.price ? next : low));
  const photo = linkableImages(product.images)[0];
  return pageMeta({
    // Long names already fill the title Google shows.
    title: product.name.length <= 36 ? `${product.name}, Dhaka Delivery` : product.name,
    description: productDescription(product, lowest, prices.length > 1),
    path: `/product/${product.slug}`,
    keywords: [product.name.toLowerCase(), ...landings.filter((landing) => landing.group !== "service" && landing.pick(product)).map((landing) => `${landing.label.toLowerCase()} dhaka`)],
    image: photo ? { src: photo, alt: product.name } : undefined,
  });
}

export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const live = await getLiveProduct(slug);
  // Deleted or never existed: a real "not found". Hidden for now: the shell says so, with suggestions.
  if (!live && !findProduct(slug, normalize(await getShopDataRaw()))) notFound();

  const category = live && openLandings(live.data).find((landing) => landing.type === live.product.type);

  return (
    <>
      {live && (
        <JsonLd
          graph={[
            productLd(live.product, live.prices, live.data),
            breadcrumbLd([{ name: "All flowers", path: "/shop" }, ...(category ? [{ name: typeLabel(live.product.type), path: landingPath(category) }] : []), { name: live.product.name, path: `/product/${slug}` }]),
          ]}
        />
      )}
      <div className="mx-auto max-w-[1240px] px-5 pb-20 pt-6 lg:px-8">
        <ProductShell slug={slug}>
          <ProductReviews slug={slug} />
        </ProductShell>
      </div>
    </>
  );
}
