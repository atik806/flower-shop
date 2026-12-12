/**
 * The site's public address, for sitemap, robots and link previews.
 * Set NEXT_PUBLIC_SITE_URL for a custom domain; on Vercel the production
 * domain is used automatically; locally it falls back to the dev server.
 */
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3101");
