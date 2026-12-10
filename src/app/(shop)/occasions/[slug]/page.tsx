import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getOccasion, occasions, products } from "@/lib/catalog";
import ShopView, { ShopSkeleton } from "../../shop/shop-view";

export function generateStaticParams() {
  return occasions.map((occasion) => ({ slug: occasion.slug }));
}

export async function generateMetadata({ params }: PageProps<"/occasions/[slug]">): Promise<Metadata> {
  const occasion = getOccasion((await params).slug);
  if (!occasion) return {};
  return { title: `${occasion.label} flowers & gifts`, description: `${occasion.intro} Same-day delivery across Dhaka.`, openGraph: { images: [occasion.image] } };
}

export default function OccasionPage({ params }: PageProps<"/occasions/[slug]">) {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <OccasionContent params={params} />
    </Suspense>
  );
}

async function OccasionContent({ params }: { params: PageProps<"/occasions/[slug]">["params"] }) {
  const occasion = getOccasion((await params).slug);
  if (!occasion) notFound();
  const matching = products.filter((product) => product.occasions.includes(occasion.slug));
  return <ShopView products={matching} title={`${occasion.label} flowers & gifts`} intro={occasion.intro} lockedOccasion={occasion.slug} />;
}
