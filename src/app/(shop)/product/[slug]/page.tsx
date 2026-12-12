import type { Metadata } from "next";
import { Suspense } from "react";
import { fromPrice, getProduct, products } from "@/lib/catalog";
import ProductReviews from "./product-reviews";
import ProductShell from "./product-shell";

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
  // Not in the seed catalogue: it may be a product added in the admin (stored in the browser).
  if (!product) {
    return (
      <div className="mx-auto max-w-[1240px] px-5 pb-20 pt-6 lg:px-8">
        <ProductShell slug={slug}>
          <ProductReviews slug={slug} />
        </ProductShell>
      </div>
    );
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images,
    brand: { "@type": "Brand", name: "Phool Ghor" },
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
        <ProductShell slug={slug}>

        <ProductReviews slug={slug} />

        </ProductShell>
      </div>
    </>
  );
}
