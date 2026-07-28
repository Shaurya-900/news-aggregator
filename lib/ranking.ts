import type { Article, Category } from "./types";

/**
 * "For You" ranking.
 *
 * The default feed is sorted purely by published_date, which means a reader
 * who only cares about Funding has to scroll past everything else. This scores
 * each article on three independent signals and sorts by the total.
 *
 * Every function here is pure and side-effect free — no database, no clock
 * except the injectable `now` — so the behaviour can be reasoned about and
 * tested directly.
 */

/**
 * Relative importance of each signal. Interest dominates — that's the entire
 * point of the tab — while recency orders the things you care about among
 * themselves and engagement only nudges.
 *
 * The weights encode one deliberate invariant: **any topic match outranks any
 * non-match.** The weakest possible match scores 0.8 × 1.5 = 1.2, while a
 * brand-new, most-saved, non-matching article tops out at
 * (1 × 0.6) + (1 × 0.35) = 0.95. So "For You" always reads as "my topics
 * first, freshest first; everything else below" — predictable, and explainable
 * to a reader in one sentence.
 *
 * The cost of that predictability is that a big story outside your topics
 * can't break into the top of this tab. That's an acceptable trade here
 * because the feed only spans the last few days and the unranked "All" view is
 * one click away. If you retune these, preserve
 * 0.8 × INTEREST > RECENCY + ENGAGEMENT or the invariant silently breaks.
 */
export const WEIGHT_INTEREST = 1.5;
export const WEIGHT_RECENCY = 0.6;
export const WEIGHT_ENGAGEMENT = 0.35;

/** A story loses half its recency score every day. */
export const RECENCY_HALF_LIFE_HOURS = 24;

/**
 * 1.0 for something published right now, 0.5 after a day, 0.25 after two.
 * Exponential decay rather than a cliff, so there's no arbitrary "older than X
 * is worthless" boundary. Unparseable or missing dates score 0.
 */
export function recencyScore(publishedDate: string, now = Date.now()): number {
  const ts = Date.parse(publishedDate);
  if (Number.isNaN(ts)) return 0;
  // Future-dated items (feeds do this occasionally) are treated as brand new,
  // not as infinitely valuable.
  const ageHours = Math.max(0, (now - ts) / 3_600_000);
  return Math.pow(0.5, ageHours / RECENCY_HALF_LIFE_HOURS);
}

/**
 * Does this article match what the reader asked for?
 *
 * One matching topic is already the whole signal — a Funding story is a
 * Funding story. Extra matches add a little so that a story tagged both
 * Funding and AI edges ahead of a Funding-only one for someone who picked
 * both. Returns 0 when the reader has chosen no interests, which makes the
 * ranking degrade gracefully into recency + engagement.
 */
export function interestScore(
  categories: Category[] | undefined,
  interests: ReadonlySet<Category>,
): number {
  if (interests.size === 0 || !categories?.length) return 0;
  const matched = categories.filter((c) => interests.has(c)).length;
  if (matched === 0) return 0;
  return Math.min(1, 0.8 + 0.2 * (matched - 1));
}

/**
 * How many readers bookmarked this, normalised against the most-saved article
 * currently in the feed.
 *
 * Logarithmic: the difference between 0 and 3 saves is meaningful, the
 * difference between 40 and 43 is not. Without the log, one unusually popular
 * story would flatten the entire signal for everything else.
 */
export function engagementScore(
  saveCount: number | undefined,
  maxSaveCount: number,
): number {
  if (!saveCount || saveCount <= 0 || maxSaveCount <= 0) return 0;
  return Math.log1p(saveCount) / Math.log1p(maxSaveCount);
}

export interface ScoreBreakdown {
  total: number;
  interest: number;
  recency: number;
  engagement: number;
}

/** The three signals, weighted and summed. Exposed for debugging/inspection. */
export function scoreArticle(
  article: Article,
  interests: ReadonlySet<Category>,
  maxSaveCount: number,
  now = Date.now(),
): ScoreBreakdown {
  const interest = interestScore(article.categories, interests);
  const recency = recencyScore(article.published_date, now);
  const engagement = engagementScore(article.saveCount, maxSaveCount);

  return {
    interest,
    recency,
    engagement,
    total:
      interest * WEIGHT_INTEREST +
      recency * WEIGHT_RECENCY +
      engagement * WEIGHT_ENGAGEMENT,
  };
}

/**
 * Rank a feed for one reader, highest score first.
 *
 * Note this *re-orders* rather than filters: an article about a topic you
 * didn't pick still appears, just further down. Dropping non-matching stories
 * would turn a 60-item feed into a 4-item one for anybody with a narrow
 * interest, and would hide genuinely big news outside their topics.
 *
 * Returns a new array; the input is not mutated.
 */
export function rankForYou(
  articles: Article[],
  interests: ReadonlySet<Category>,
  now = Date.now(),
): Article[] {
  const maxSaveCount = articles.reduce(
    (max, a) => Math.max(max, a.saveCount ?? 0),
    0,
  );

  const scored = articles.map((article) => ({
    article,
    score: scoreArticle(article, interests, maxSaveCount, now).total,
  }));

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    // Explicit recency tiebreak rather than relying on sort stability, so the
    // order is well-defined even for two articles that score identically.
    return (
      Date.parse(b.article.published_date) - Date.parse(a.article.published_date)
    );
  });

  return scored.map((s) => s.article);
}
