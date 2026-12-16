"use client";

import { Reveal } from "@/components/motion";
import { Rating } from "@/components/product-card";
import { formatDate } from "@/lib/delivery";
import { findProduct, reviewsForProduct, useShopData } from "@/lib/shop-data";

/** Reviews under a product, from the admin's review list. */
export default function ProductReviews({ slug }: { slug: string }) {
  const data = useShopData();
  const product = findProduct(slug, data);
  const { own, shown } = reviewsForProduct(slug, data);
  if (!product || shown.length === 0) return null;
  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="mt-24">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">Reviews</p>
          <h2 id="reviews-heading" className="display-font mt-2 text-3xl font-bold text-ink sm:text-4xl">{own.length > 0 ? "What customers say" : "Loved across Dhaka"}</h2>
        </div>
        {product.reviewCount > 0 && (
          <div className="text-right">
            <p className="display-font text-4xl font-bold text-ink">{product.rating.toFixed(1)}</p>
            <Rating value={product.rating} count={product.reviewCount} />
          </div>
        )}
      </Reveal>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {shown.map((review, index) => (
          <Reveal key={review.id} delay={index * 80} className="rounded-lg border border-line bg-surface p-6">
            <div className="flex items-center justify-between gap-3">
              <Rating value={review.rating} />
              <span className="text-xs text-subtle">{formatDate(review.date)}</span>
            </div>
            <p className="display-font mt-4 text-lg font-semibold text-ink">{review.title}</p>
            <p className="mt-2 text-sm leading-6 text-muted">{review.body}</p>
            <p className="mt-4 text-xs text-subtle">
              <span className="font-semibold text-ink">{review.name}</span>
              {review.area && ` · ${review.area}`}
              {review.occasion && ` · ${review.occasion}`}
              {review.product !== slug && findProduct(review.product, data) && ` · review of ${findProduct(review.product, data)!.name}`}
            </p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
