import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/checkout", "/cart", "/account", "/order"] },
    sitemap: "http://localhost:3101/sitemap.xml",
  };
}
