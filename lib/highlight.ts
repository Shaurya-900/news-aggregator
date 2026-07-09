import type { Article } from "./types";

/** How long an E-Cell highlight stays featured before reverting to a normal post. */
export const HIGHLIGHT_WINDOW_MS = 2 * 24 * 60 * 60 * 1000; // exactly 2 days

/**
 * Is this article a *currently active* highlight? True only when it's flagged
 * as a highlight AND its highlight_at timestamp is within the last 2 days.
 * After the window, it returns false — the post is treated as a normal story.
 *
 * Pure and client-safe (no DB import) so both FeedLayout and NewsCard can call
 * it. `now` is injectable for testing.
 */
export function isActiveHighlight(article: Article, now = Date.now()): boolean {
  if (!article.isHighlight || !article.highlightAt) return false;
  const stampedAt = new Date(article.highlightAt).getTime();
  if (Number.isNaN(stampedAt)) return false;
  return now - stampedAt < HIGHLIGHT_WINDOW_MS;
}
