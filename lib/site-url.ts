/**
 * This deployment's absolute origin, no trailing slash.
 *
 * Needed anywhere a URL has to work outside the browser that requested it —
 * OG image metadata (social crawlers reject relative paths) and now digest
 * emails (a link in an inbox has no "current origin" to resolve against).
 *
 * VERCEL_PROJECT_PRODUCTION_URL is injected by Vercel; NEXT_PUBLIC_SITE_URL
 * lets a custom domain override it, and localhost keeps dev warning-free.
 */
export function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000")
  );
}
