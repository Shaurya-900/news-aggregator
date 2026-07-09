import { clerkMiddleware } from "@clerk/nextjs/server";

/**
 * Bare Clerk proxy (Next.js 16 renamed the "middleware" file convention to
 * "proxy"): it wires Clerk's auth into every request (so `auth()` works in
 * pages and route handlers) but does NOT itself gate any route.
 *
 * As of Clerk 7.5, path-based route matching in middleware is deprecated in
 * favour of "resource-based" checks — we guard each protected page and API
 * route where the data is actually read (see app/saved, app/submit, app/admin
 * and the /api routes). That can't drift out of sync with Next.js routing the
 * way a middleware path list can.
 */
export default clerkMiddleware();

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless found in search params.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes.
    "/(api|trpc)(.*)",
  ],
};
