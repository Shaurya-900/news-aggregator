/**
 * Label for the personalised tab. Not a real article category — it's a view of
 * the whole feed, re-ranked (see lib/ranking.ts).
 *
 * Lives here rather than in HomeFeed so GlassHeader can recognise the chip and
 * mark it without importing from the component that imports GlassHeader.
 */
export const FOR_YOU = "For You";

// Filter chips shown in the FilterCarousel. "All" is the catch-all view.
export const CATEGORIES = ["All", "Funding", "AI", "Web3", "IPO", "Policy", "M&A", "Leadership"] as const;

export type Filter = (typeof CATEGORIES)[number];

// A concrete category an article can be tagged with. "General" is the fallback
// for items the ingestion pipeline can't confidently bucket.
export type Category = Exclude<Filter, "All"> | "General";

// Where an article came from. Drives which surface it shows on:
//   - "rss"      → the RSS ingestion pipeline (default, auto-approved)
//   - "linkedin" → the E-Cell's LinkedIn posts (ingested as highlights)
//   - "ecell"    → internal posts an admin adds manually in the dashboard
//   - "user"     → submitted by a visitor via /submit (needs admin approval)
export type SourceType = "rss" | "linkedin" | "ecell" | "user";

// Moderation state. Only "APPROVED" articles appear on the public feed.
// RSS + LinkedIn items are born "APPROVED"; user submissions start "PENDING".
export type ArticleStatus = "PENDING" | "APPROVED" | "REJECTED";

/**
 * Canonical article shape used across the UI.
 *
 * Mirrors the Turso `articles` table (title, summary, source, url,
 * published_date, categories) so the API route can swap mock data for a real
 * DB/RSS query without the frontend changing. `id` and `image` are UI-side
 * conveniences — `image` is optional because RSS items don't always carry one.
 */
export interface Article {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  published_date: string; // ISO 8601 string
  categories: Category[];
  image?: string;
  // Added in v3 (saved posts / LinkedIn / submissions). Optional so older code
  // paths and mock data that don't set them still type-check.
  sourceType?: SourceType;
  status?: ArticleStatus;
  // E-Cell Highlight (Step 3): whether this post is currently featured, and the
  // ISO timestamp it became a highlight (drives the 2-day expiry in the feed).
  isHighlight?: boolean;
  highlightAt?: string | null;
  // True when the currently signed-in user has bookmarked this article. The API
  // sets this per-request; it is not a column on the articles table.
  saved?: boolean;
  // How many readers in total have bookmarked this article — the engagement
  // signal behind For You ranking. An aggregate over every user, deliberately
  // NOT per-viewer, so it's safe to bake into the cached home page.
  saveCount?: number;
}

export interface NewsResponse {
  articles: Article[];
  count: number;
  generatedAt: string;
}
