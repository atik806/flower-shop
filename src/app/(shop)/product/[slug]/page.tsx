import type { Metadata } from "next";
import { Suspense } from "react";
import { products } from "@/lib/catalog";
import { getShopDataRaw } from "@/lib/shop-data.server";
import { findProduct, isListed, normalize, saleSizes } from "@/lib/shop-model";
import ProductReviews from "./product-reviews";
import ProductShell from "./product-shell";

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

/** The product as the shop sells it now (admin edits included), or undefined if it's deleted or hidden. */
async function liveProduct(slug: string) {
  const data = normalize(await getShopDataRaw());
  const product = findProduct(slug, data);
  return product && isListed(product, data) ? { product, data } : undefined;
}

/** Uploaded photos are data URLs; only real image paths are worth putting in metadata. */
const linkableImages = (images: string[]) => images.filter((src) => !src.startsWith("data:"));

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const live = await liveProduct(slug);
  if (!live) return { title: "Product not found", robots: { index: false } };
  const { product, data } = live;
  const prices = saleSizes(product, data).map((size) => size.price);
  const images = linkableImages(product.images).slice(0, 1);
  return {
    title: `${product.name}: ${product.tagline}`,
    description: `${product.description} ${prices.length > 1 ? "From " : ""}৳${Math.min(...prices).toLocaleString("en-IN")}. ${product.sameDay ? "Same-day delivery in Dhaka." : "Next-day delivery in Dhaka."}`,
    ...(images.length ? { openGraph: { images } } : {}),
  };
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto grid max-w-[1240px] gap-10 px-5 pb-20 pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:px-8" aria-busy="true">
      <div className="skeleton aspect-[4/5] rounded-lg" />
      <div className="space-y-4">
        <div className="skeleton h-4 w-24 rounded" />
        <div className="skeleton h-12 w-3/4 rounded" />
        <div className="skeleton h-24 rounded" />
        <div className="skeleton h-28 rounded" />
      </div>
    </div>
  );
}

async function ProductContent({ params }: { params: PageProps<"/product/[slug]">["params"] }) {
  const { slug } = await params;
  const live = await liveProduct(slug);
  // Deleted or hidden: the shell shows "not found" / "not available" with suggestions.
  if (!live) {
    return (
      <div className="mx-auto max-w-[1240px] px-5 pb-20 pt-6 lg:px-8">
        <ProductShell slug={slug}>
          <ProductReviews slug={slug} />
        </ProductShell>
      </div>
    );
  }

  const { product, data } = live;
  const prices = saleSizes(product, data).map((size) => size.price);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: linkableImages(product.images),
    brand: { "@type": "Brand", name: "Phool Ghor" },
    // Google rejects an AggregateRating with no reviews, and a new product has none yet.
    ...(product.reviewCount > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount } } : {}),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "BDT",
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      availability: product.soldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-[1240px] px-5 pb-20 pt-6 lg:px-8">
        <ProductShell slug={slug}>

        <ProductReviews slug={slug} />

        </ProductShell>
      </div>
    </>
  );
}
