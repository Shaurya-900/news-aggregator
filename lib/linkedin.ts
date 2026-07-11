import { ensureSchema, insertArticle, type ArticleInput } from "./db";

/**
 * LinkedIn ingestion for the E-Cell's two pages:
 *   • https://www.linkedin.com/in/entrepreneurship-cell-shiv-nadar-university-568087141/
 *   • https://www.linkedin.com/school/entrepreneurshipcellshivnadaruniversity/
 *
 * IMPORTANT — on the scraping method: raw HTML scraping with Cheerio does NOT
 * work here (LinkedIn serves an empty JS shell + a login/auth wall to logged-out
 * requests), and headless Puppeteer both violates LinkedIn's ToS and can't run
 * on Vercel's serverless runtime without a bundled chromium (@sparticuz/chromium)
 * — brittle and easily IP-blocked. The robust, production-safe approach is a
 * third-party API wrapper (e.g. a RapidAPI "LinkedIn Company/Profile Posts"
 * provider) or LinkedIn's official Marketing API (approved app + OAuth).
 *
 * So `fetchLinkedInPosts()` calls a configurable provider; swapping providers
 * (or wiring in a Cheerio parser if you later proxy through an authenticated
 * source) never touches the cron route.
 *
 * Required environment variables (add to .env.local and Vercel):
 *   LINKEDIN_API_URL   — the wrapper endpoint to call
 *   LINKEDIN_API_KEY   — your RapidAPI / provider key
 *   LINKEDIN_ORG_ID    — the E-Cell company/page identifier to fetch
 */

/** The E-Cell's LinkedIn pages we ingest from (used by the provider request). */
export const ECELL_LINKEDIN_URLS = [
  "https://www.linkedin.com/in/entrepreneurship-cell-shiv-nadar-university-568087141/",
  "https://www.linkedin.com/school/entrepreneurshipcellshivnadaruniversity/",
] as const;

/** Normalised shape we map every provider's response into. */
export interface LinkedInPost {
  id: string; // provider's stable post id — becomes part of our unique URL
  text: string;
  url: string; // permalink to the post on LinkedIn
  publishedAt: string; // ISO 8601
  imageUrl?: string | null;
}

/**
 * Call the configured provider and return normalised posts.
 * Returns [] (and logs) when env vars are missing, so a mis-configured deploy
 * degrades gracefully instead of crashing the cron.
 *
 * TODO(you): replace the fetch/mapping below with your chosen provider's exact
 * request + response fields — the docs example structure is a placeholder.
 */
export async function fetchLinkedInPosts(): Promise<LinkedInPost[]> {
  const apiUrl = process.env.LINKEDIN_API_URL;
  const apiKey = process.env.LINKEDIN_API_KEY;
  const orgId = process.env.LINKEDIN_ORG_ID;

  if (!apiUrl || !apiKey || !orgId) {
    console.warn(
      "LinkedIn env vars missing (LINKEDIN_API_URL / LINKEDIN_API_KEY / LINKEDIN_ORG_ID) — skipping.",
    );
    return [];
  }

  const res = await fetch(`${apiUrl}?org=${encodeURIComponent(orgId)}`, {
    headers: {
      // Header name depends on the provider. RapidAPI typically uses:
      "x-rapidapi-key": apiKey,
      // Some providers use `Authorization: Bearer <key>` instead — adjust here.
    },
    // Never cache the upstream call; the cron controls freshness.
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`LinkedIn provider responded ${res.status}`);
  }

  const data = (await res.json()) as { posts?: RawPost[] };

  // Map the provider's raw items into our LinkedInPost shape. Field names below
  // are placeholders — rename to match your provider's actual JSON.
  return (data.posts ?? []).map((p) => ({
    id: String(p.id ?? p.urn ?? p.activityId ?? ""),
    text: String(p.text ?? p.commentary ?? ""),
    url: String(p.postUrl ?? p.permalink ?? ""),
    publishedAt: p.publishedAt
      ? new Date(p.publishedAt).toISOString()
      : new Date().toISOString(),
    imageUrl: p.imageUrl ?? p.image ?? null,
  }));
}

// Loose shape for whatever the provider returns — kept permissive on purpose.
interface RawPost {
  id?: string | number;
  urn?: string;
  activityId?: string;
  text?: string;
  commentary?: string;
  postUrl?: string;
  permalink?: string;
  publishedAt?: string | number;
  imageUrl?: string;
  image?: string;
}

export interface LinkedInIngestResult {
  ok: boolean;
  fetched: number;
  inserted: number;
  skippedExisting: number;
  error?: string;
}

/**
 * Fetch the E-Cell's LinkedIn posts and store any new ones as `source_type:
 * "linkedin"`, `status: "APPROVED"` articles (they're trusted, so they skip the
 * moderation queue and show straight on /blog). Deduped by URL like RSS.
 */
export async function ingestLinkedIn(): Promise<LinkedInIngestResult> {
  await ensureSchema();

  try {
    const posts = await fetchLinkedInPosts();
    let inserted = 0;
    let skippedExisting = 0;

    for (const post of posts) {
      if (!post.text || !post.url) continue;

      const title =
        post.text.length > 100 ? `${post.text.slice(0, 97).trimEnd()}…` : post.text;

      const article: ArticleInput = {
        title,
        summary: post.text,
        source: "E-Cell LinkedIn",
        url: post.url,
        published_date: post.publishedAt,
        categories: ["General"],
        image_url: post.imageUrl ?? null,
        source_type: "linkedin",
        status: "APPROVED",
        // Fresh LinkedIn posts are highlights. highlight_at is the post's own
        // publish time, so the feed features it for exactly 2 days from then and
        // then treats it as a normal story (see lib/highlight.ts).
        is_highlight: true,
        highlight_at: post.publishedAt,
      };

      const id = await insertArticle(article);
      if (id) inserted++;
      else skippedExisting++;
    }

    return { ok: true, fetched: posts.length, inserted, skippedExisting };
  } catch (error) {
    return {
      ok: false,
      fetched: 0,
      inserted: 0,
      skippedExisting: 0,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
