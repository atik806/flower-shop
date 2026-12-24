import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    // Basket, checkout, account and order pages are not listed: they carry a "noindex" tag, and a
    // crawler has to be able to open a page to see it (a blocked address can still be indexed bare).
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
