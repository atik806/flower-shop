import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronRightIcon } from "@/components/icons";
import { Reveal } from "@/components/motion";
import ProductCard, { Rating } from "@/components/product-card";
import { fromPrice, getProduct, products, relatedProducts, typeLabel } from "@/lib/catalog";
import { reviewsFor, reviews as allReviews } from "@/lib/reviews";
import { formatDate } from "@/lib/delivery";
import ProductDetail from "./product-detail";

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return {};
  return {
    title: `${product.name}: ${product.tagline}`,
    description: `${product.description} From ৳${fromPrice(product).toLocaleString("en-IN")}. ${product.sameDay ? "Same-day delivery in Dhaka." : "Next-day delivery in Dhaka."}`,
    openGraph: { images: [product.images[0]] },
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
  const product = getProduct(slug);
  if (!product) notFound();

  const own = reviewsFor(slug);
  const reviews = own.length >= 3 ? own : [...own, ...allReviews.filter((review) => review.product !== slug)].slice(0, 4);
  const related = relatedProducts(product);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images,
    brand: { "@type": "Brand", name: "Lumiere Flowers" },
    aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "BDT",
      lowPrice: fromPrice(product),
      highPrice: Math.max(...product.sizes.map((size) => size.price)),
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-[1240px] px-5 pb-20 pt-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-subtle">
          <Link href="/" className="hover:text-rose-ink">Home</Link>
          <ChevronRightIcon size={12} />
          <Link href={`/shop?type=${product.type}`} className="hover:text-rose-ink">{typeLabel(product.type)}</Link>
          <ChevronRightIcon size={12} />
          <span aria-current="page" className="text-ink">{product.name}</span>
        </nav>
        <ProductDetail slug={slug} />

        <section id="reviews" aria-labelledby="reviews-heading" className="mt-24">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">Reviews</p>
              <h2 id="reviews-heading" className="display-font mt-2 text-3xl font-bold text-ink sm:text-4xl">{own.length > 0 ? "What customers say" : "Loved across Dhaka"}</h2>
            </div>
            <div className="text-right">
              <p className="display-font text-4xl font-bold text-ink">{product.rating.toFixed(1)}</p>
              <Rating value={product.rating} count={product.reviewCount} />
            </div>
          </Reveal>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {reviews.map((review, index) => (
              <Reveal key={review.id} delay={index * 80} className="rounded-lg border border-line bg-surface p-6">
                <div className="flex items-center justify-between gap-3">
                  <Rating value={review.rating} />
                  <span className="text-xs text-subtle">{formatDate(review.date)}</span>
                </div>
                <p className="display-font mt-4 text-lg font-semibold text-ink">{review.title}</p>
                <p className="mt-2 text-sm leading-6 text-muted">{review.body}</p>
                <p className="mt-4 text-xs text-subtle">
                  <span className="font-semibold text-ink">{review.name}</span> · {review.area} · {review.occasion}
                  {review.product !== slug && ` · review of ${getProduct(review.product)?.name}`}
                </p>
              </Reveal>
            ))}
          </div>
        </section>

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
      </div>
    </>
  );
}
