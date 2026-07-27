import { getArticles } from "@/lib/db";
import { HomeFeed } from "@/components/HomeFeed";

// @libsql/client needs the Node.js runtime (not Edge).
export const runtime = "nodejs";

/**
 * Regenerate the page at most once every 5 minutes (matching the freshness the
 * old /api/news Cache-Control header targeted). Between regenerations Vercel
 * serves prebuilt HTML from the edge, so the overwhelming majority of visits
 * cost zero Turso reads — which matters on a free database plan where the RSS
 * cron is already adding hundreds of rows a day.
 *
 * Deliberately not force-dynamic: nothing on this page varies per user. The
 * signed-in bits (bookmark state, the user menu) are client components that
 * hydrate on top of this shared HTML.
 */
export const revalidate = 300;

/**
 * The feed, rendered on the server.
 *
 * This used to be a client component that mounted empty and fetched
 * /api/news from a useEffect — a four-step waterfall on every visit (blank
 * HTML → download JS → hydrate → *then* start the request). Reading Turso here
 * collapses that: the articles are in the very first HTML response, so there's
 * no blank-then-fill, no loading state to manage, and crawlers see the stories
 * instead of an empty <div>.
 *
 * Errors are intentionally not caught. If Turso is unreachable during
 * regeneration, Next keeps serving the last good copy of this page rather than
 * caching a failure; anything it can't absorb surfaces through app/error.tsx.
 */
export default async function Home() {
  const articles = await getArticles();

  return <HomeFeed articles={articles} />;
}
