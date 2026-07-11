import Parser from "rss-parser";
import { ensureSchema, insertArticle, type ArticleInput } from "./db";
import type { Category } from "./types";

/**
 * RSS sources to aggregate. Add or remove feeds here.
 *
 * Every feed below was verified reachable (HTTP 200 with a non-empty body)
 * and confirmed to carry real per-item images (via `media:content`,
 * `<enclosure>`, or an `<img>` in the body that extractImage() falls back to)
 * — some plausible-looking feeds were tried and rejected: inc42.com/feed
 * returns 200 with an empty body, yourstory.com/feed and
 * news.crunchbase.com/feed both 403 (bot-blocked).
 */
const RSS_FEEDS = [
  "https://techcrunch.com/feed/",
  "https://thestartupmag.com/feed",
  "https://startupdaily.net/feed",
  "https://www.eu-startups.com/feed",
  "https://www.ycombinator.com/blog/rss",
  "https://b2b.economictimes.indiatimes.com/rss/psu",
  "https://b2b.economictimes.indiatimes.com/rss/startup",
  "https://b2b.economictimes.indiatimes.com/rss/makers",
  "https://www.nytimes.com/svc/collections/v1/publish/https://www.nytimes.com/section/business/economy/rss.xml",
  "https://venturebeat.com/feed",
  "https://thenextweb.com/feed",
  "https://entrackr.com/rss",
  "https://www.livemint.com/rss/companies",
  "https://businessoutreach.in/startup/feed",
  "https://startuptalky.com/rss/",

];

/**
 * Lightweight relevance gate. Feeds are already startup-focused, but this drops
 * obvious off-topic items. Matched against the title + summary (lowercased).
 */
const RELEVANCE_KEYWORDS = [
  "startup",
  "founder",
  "funding",
  "raise",
  "raised",
  "seed",
  "series",
  "venture",
  "vc",
  "investment",
  "investor",
  "valuation",
  "acquire",
  "acquisition",
  "ai",
  "launch",
  "pitch",
  "accelerator",
  "incubator",
  "web3",
  "crypto",
];

// Category detection rules.
const CATEGORY_RULES: { category: Category; keywords: string[] }[] = [
  {
    category: "Web3",
    keywords: [
      "web3",
      "crypto",
      "blockchain",
      "bitcoin",
      "ethereum",
      "token",
      "defi",
      "nft",
      "on-chain",
      "onchain",
    ],
  },
  {
    category: "Funding",
    keywords: [
      "funding",
      "raises",
      "raised",
      "series a",
      "series b",
      "series c",
      "seed round",
      "pre-seed",
      "valuation",
      "venture",
      "investment",
      "million",
      "billion",
      "$",
    ],
  },
  {
    category: "AI",
    keywords: [
      "ai",
      "artificial intelligence",
      "machine learning",
      "llm",
      "gpt",
      "openai",
      "anthropic",
      "agent",
      "neural",
      "model",
    ],
  },
  {
    category: "IPO",
    keywords: [
      "ipo",
      "initial public offering",
      "public listing",
      "stock exchange debut",
      "drhp",
      "sebi approval",
    ],
  },
  {
    category: "Policy",
    keywords: [
      "policy",
      "regulation",
      "regulatory",
      "ministry",
      "rbi",
      "sebi",
      "compliance",
      "budget",
      "parliament",
    ],
  },
  {
    category: "M&A",
    keywords: [
      "acquire",
      "acquisition",
      "acquires",
      "merger",
      "merges",
      "buyout",
      "stake sale",
      "acquired by",
    ],
  },
  {
    category: "Leadership",
    keywords: [
      "ceo",
      "cfo",
      "coo",
      "steps down",
      "resigns",
      "resignation",
      "appoints",
      "appointment",
      "co-founder exits",
      "leadership change",
    ],
  },
];

// Extra RSS fields we want for image extraction.
type FeedItem = {
  title?: string;
  link?: string;
  pubDate?: string;
  isoDate?: string;
  content?: string;
  contentSnippet?: string;
  "content:encoded"?: string;
  enclosure?: { url?: string; type?: string };
  "media:content"?: { $?: { url?: string; medium?: string; type?: string } };
  "media:thumbnail"?: { $?: { url?: string } };
};

const parser: Parser<unknown, FeedItem> = new Parser({
  timeout: 15000,
  headers: { "User-Agent": "ECell-News-Aggregator/1.0 (+https://snu.edu.in)" },
  customFields: {
    item: [
      "content:encoded",
      ["media:content", "media:content"],
      ["media:thumbnail", "media:thumbnail"],
    ],
  },
});

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#8217;|&rsquo;/g, "'")
    .replace(/&#8216;|&lsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function buildSummary(item: FeedItem): string {
  const raw =
    item.contentSnippet ||
    stripHtml(item.content || item["content:encoded"] || "");
  return raw.length > 280 ? `${raw.slice(0, 277).trimEnd()}…` : raw;
}

function extractImage(item: FeedItem): string | null {
  if (item.enclosure?.url && item.enclosure.type?.startsWith("image")) {
    return item.enclosure.url;
  }
  if (item["media:content"]?.$?.url) {
    const m = item["media:content"].$;
    if (!m.medium || m.medium === "image" || m.type?.startsWith("image")) {
      return m.url ?? null;
    }
  }
  if (item["media:thumbnail"]?.$?.url) {
    return item["media:thumbnail"].$.url ?? null;
  }
  // Fall back to the first <img> in the article body.
  const body = item["content:encoded"] || item.content || "";
  const match = body.match(/<img[^>]+src=["']([^"']+)["']/i);
  return match ? match[1] : null;
}

/**
 * Build a keyword matcher. Short acronyms (≤3 chars, e.g. "ai", "vc", "gpt")
 * are matched on word boundaries so they don't trigger inside unrelated words
 * like "email" or "retail"; longer keywords use plain substring matching so
 * stems still match ("raise" → "raised", "model" → "models").
 */
function compileMatcher(keywords: string[]): (text: string) => boolean {
  const loose: string[] = [];
  const strict: RegExp[] = [];
  for (const kw of keywords) {
    if (kw.length <= 3 && /^[a-z0-9]+$/.test(kw)) {
      strict.push(new RegExp(`\\b${kw}\\b`, "i"));
    } else {
      loose.push(kw.toLowerCase());
    }
  }
  return (text: string) => {
    const lower = text.toLowerCase();
    return loose.some((k) => lower.includes(k)) || strict.some((r) => r.test(text));
  };
}

function compileScorer(keywords: string[]): (text: string) => number {
  const compiled = keywords.map((kw) => {
    if (kw.length <= 3 && /^[a-z0-9]+$/.test(kw)) {
      return { type: "strict", regex: new RegExp(`\\b${kw}\\b`, "i") } as const;
    } else {
      return { type: "loose", term: kw.toLowerCase() } as const;
    }
  });

  return (text: string) => {
    const lower = text.toLowerCase();
    let score = 0;
    for (const rule of compiled) {
      if (rule.type === "loose") {
        if (lower.includes(rule.term)) score++;
      } else {
        if (rule.regex.test(text)) score++;
      }
    }
    return score;
  };
}

const CATEGORY_SCORE_THRESHOLD = 1;

const matchesRelevance = compileMatcher(RELEVANCE_KEYWORDS);
const categoryScorers = CATEGORY_RULES.map((rule) => ({
  category: rule.category,
  scoreFn: compileScorer(rule.keywords),
}));

function categorize(text: string): Category[] {
  const matched: Category[] = [];
  for (const scorer of categoryScorers) {
    if (scorer.scoreFn(text) >= CATEGORY_SCORE_THRESHOLD) {
      matched.push(scorer.category);
    }
  }
  return matched.length > 0 ? matched : ["General"];
}

/** Parse a feed date safely, falling back to "now" for missing/invalid values. */
function toISODate(item: FeedItem): string {
  const candidate = item.isoDate || item.pubDate;
  if (candidate) {
    const date = new Date(candidate);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return new Date().toISOString();
}

export interface IngestResult {
  ok: boolean;
  feedsProcessed: number;
  itemsSeen: number;
  inserted: number;
  skippedExisting: number;
  errors: { feed: string; message: string }[];
  durationMs: number;
}

interface FeedFetchResult {
  itemsSeen: number;
  inserted: number;
  skippedExisting: number;
  error?: { feed: string; message: string };
}

/** Fetch + upsert a single feed. Never throws — errors come back in the result. */
async function ingestOneFeed(feedUrl: string): Promise<FeedFetchResult> {
  try {
    const feed = await parser.parseURL(feedUrl);
    const source = feed.title || new URL(feedUrl).hostname;

    let itemsSeen = 0;
    let inserted = 0;
    let skippedExisting = 0;

    for (const item of feed.items as FeedItem[]) {
      if (!item.title || !item.link) continue;

      const summary = buildSummary(item);
      const haystack = `${item.title} ${summary}`;
      if (!matchesRelevance(haystack)) continue;

      itemsSeen++;

      const article: ArticleInput = {
        title: stripHtml(item.title),
        summary,
        source,
        url: item.link,
        published_date: toISODate(item),
        categories: categorize(`${haystack} ${source}`),
        image_url: extractImage(item),
      };

      const wasInserted = await insertArticle(article);
      if (wasInserted) inserted++;
      else skippedExisting++;
    }

    return { itemsSeen, inserted, skippedExisting };
  } catch (error) {
    return {
      itemsSeen: 0,
      inserted: 0,
      skippedExisting: 0,
      error: {
        feed: feedUrl,
        message: error instanceof Error ? error.message : String(error),
      },
    };
  }
}

/**
 * Fetch all feeds, filter + categorize the items, and upsert them into Turso.
 * Designed to be safe to run repeatedly (dedupes by URL) and resilient to a
 * single feed failing.
 *
 * Feeds are fetched in parallel, not sequentially: each feed's parser call has
 * its own 15s timeout, and with a growing feed list a sequential loop's
 * worst-case runtime (feeds × 15s) could exceed the cron route's 60s
 * maxDuration and get killed mid-run. Parallel fetches keep the worst case
 * around a single feed's timeout regardless of how many feeds are configured.
 */
export async function ingestFeeds(): Promise<IngestResult> {
  const startedAt = Date.now();
  await ensureSchema();

  const results = await Promise.all(RSS_FEEDS.map(ingestOneFeed));

  let itemsSeen = 0;
  let inserted = 0;
  let skippedExisting = 0;
  const errors: { feed: string; message: string }[] = [];

  for (const result of results) {
    itemsSeen += result.itemsSeen;
    inserted += result.inserted;
    skippedExisting += result.skippedExisting;
    if (result.error) errors.push(result.error);
  }

  return {
    ok: errors.length < RSS_FEEDS.length, // ok unless every feed failed
    feedsProcessed: RSS_FEEDS.length,
    itemsSeen,
    inserted,
    skippedExisting,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
