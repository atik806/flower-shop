import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import JsonLd from "@/components/json-ld";
import { getOccasion, occasions } from "@/lib/catalog";
import { breadcrumbLd, occasionCanonical, occasionIndexable, occasionProducts, occasionSearchName, pageMeta, productListLd } from "@/lib/seo";
import { getShopDataRaw } from "@/lib/shop-data.server";
import { normalize, occasionFor } from "@/lib/shop-model";
import ShopView, { ShopSkeleton } from "../../shop/shop-view";

export function generateStaticParams() {
  return occasions.map((occasion) => ({ slug: occasion.slug }));
}

export async function generateMetadata({ params }: PageProps<"/occasions/[slug]">): Promise<Metadata> {
  const slug = getOccasion((await params).slug)?.slug;
  if (!slug) return {};
  const data = normalize(await getShopDataRaw());
  const occasion = occasionFor(slug, data);
  const image = occasionProducts(slug, data)[0]?.images[0] ?? occasion.image;
  return pageMeta({
    title: `${occasionSearchName[slug]} Delivery in Dhaka`,
    description: `${occasion.intro} Order online for same-day delivery across Dhaka.`,
    path: occasionCanonical(slug, data),
    image: { src: image, alt: `${occasionSearchName[slug]} bouquet from Phool Ghor, Dhaka` },
    // An occasion the admin switched off isn't linked from the shop, so it stays out of search too.
    // Unless it points to its search page: "noindex" there could be read as meant for that page too.
    index: occasionIndexable(slug, data) || occasionCanonical(slug, data) !== `/occasions/${slug}`,
  });
}

export default function OccasionPage({ params }: PageProps<"/occasions/[slug]">) {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <OccasionContent params={params} />
    </Suspense>
  );
}

async function OccasionContent({ params }: { params: PageProps<"/occasions/[slug]">["params"] }) {
  const slug = getOccasion((await params).slug)?.slug;
  if (!slug) notFound();
  const data = normalize(await getShopDataRaw());
  const name = `${occasionFor(slug, data).label} flowers`;
  return (
    <>
      {occasionIndexable(slug, data) && (
        <JsonLd graph={[breadcrumbLd([{ name: "All flowers", path: "/shop" }, { name, path: `/occasions/${slug}` }]), productListLd(name, occasionProducts(slug, data))]} />
      )}
      <ShopView lockedOccasion={slug} />
    </>
  );
}
