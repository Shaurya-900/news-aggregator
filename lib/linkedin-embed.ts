/**
 * First-party reader for LinkedIn's *public* post-embed endpoint.
 *
 * Background — what the old widget did, and why this replaces it:
 * `components/LatestLinkedInPost.tsx` used to drop LinkedIn's own iframe
 * (`https://www.linkedin.com/embed/feed/update/<urn>`) into the sidebar at a
 * hardcoded 504x1824px and shrink it with a CSS `transform: scale()`, then crop
 * it at a magic 350px because a cross-origin iframe can't be measured. That
 * pixel math was tuned to one specific post and silently breaks on any other.
 *
 * It turns out the same endpoint server-renders everything we need as plain
 * HTML — the full post body is in `og:description` (verified byte-identical to
 * the in-DOM body), plus author, avatar, media and reaction count. So we fetch
 * it once on the server, parse it, and render a real card in our own markup.
 * No iframe, no scale hack, no magic crop, and none of LinkedIn's ~31KB page +
 * tracking scripts running in our visitors' browsers.
 *
 * Parsing is deliberately regex-based and defensive: no new dependency, and
 * every field except `text`/`permalink` degrades to null rather than throwing
 * if LinkedIn reshuffles their markup.
 */

/** The post shown in the sidebar when no `urn` is supplied. */
export const DEFAULT_FEATURED_URN = "urn:li:share:7484633100506001408";

export interface LinkedInEmbedAuthor {
  name: string | null;
  headline: string | null;
  avatarUrl: string | null;
  profileUrl: string | null;
}

export interface LinkedInEmbedPost {
  /** Canonical activity URN, resolved by LinkedIn (a share URN redirects to it). */
  urn: string;
  /** Public permalink to the post. */
  permalink: string;
  /** Full post body, newlines preserved. */
  text: string;
  /** Post media, or null for a text-only post. */
  imageUrl: string | null;
  author: LinkedInEmbedAuthor;
  /** LinkedIn only exposes a relative stamp ("1w"), never an absolute date. */
  relativeTime: string | null;
  reactions: number | null;
  fetchedAt: string;
}

/**
 * LinkedIn URNs we accept. Kept strict on purpose: this value is interpolated
 * into an outbound URL, so restricting it to a known scheme + digits means the
 * route can never be coerced into fetching an arbitrary host.
 */
const URN_PATTERN = /urn:li:(share|activity|ugcPost):(\d{5,25})/;

/**
 * Pull a safe URN out of a bare URN, an embed URL, or a normal feed URL.
 * Returns null for anything that isn't recognisably a LinkedIn post URN.
 */
export function normalizeUrn(input: string | null | undefined): string | null {
  if (!input) return null;
  const match = URN_PATTERN.exec(input);
  return match ? `urn:li:${match[1]}:${match[2]}` : null;
}

export function buildEmbedUrl(urn: string): string {
  return `https://www.linkedin.com/embed/feed/update/${urn}`;
}

/** Minimal HTML entity decoder — enough for LinkedIn's escaped attributes. */
function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function stripTags(value: string): string {
  return value.replace(/<[^>]+>/g, "");
}

/** Read a `<meta property|name="…" content="…">` value. */
function readMeta(html: string, key: string): string | null {
  const pattern = new RegExp(
    `<meta[^>]*(?:property|name)="${key.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&",
    )}"[^>]*content="([^"]*)"`,
    "i",
  );
  const match = pattern.exec(html);
  return match ? decodeEntities(match[1]) : null;
}

/** First capture group of `pattern`, cleaned of tags and whitespace. */
function readText(html: string, pattern: RegExp): string | null {
  const match = pattern.exec(html);
  if (!match?.[1]) return null;
  const value = decodeEntities(stripTags(match[1])).trim();
  return value || null;
}

/**
 * Turn an embed page into a `LinkedInEmbedPost`.
 * Exported separately from the fetch so it can be unit-tested against a fixture.
 */
export function parseEmbedHtml(
  html: string,
  requestedUrn: string,
): LinkedInEmbedPost | null {
  // The <article> carries the canonical activity URN, which is what permalinks
  // use — it differs from the share URN you may have started with.
  const canonicalUrn =
    normalizeUrn(/data-activity-urn="([^"]+)"/.exec(html)?.[1]) ??
    normalizeUrn(readMeta(html, "og:url")) ??
    requestedUrn;

  // og:description is the complete post body (not a truncation) with newlines
  // intact; the in-DOM body is the fallback if that meta ever disappears.
  const text =
    readMeta(html, "og:description") ??
    readText(
      html,
      /<p[^>]*attributed-text-segment-list__content[^>]*>([\s\S]*?)<\/p>/i,
    );

  if (!text) return null;

  // Only treat media as the post's image if it's a feedshare asset. og:image
  // falls back to a generic LinkedIn graphic on text-only posts, and we'd
  // rather render no image than a meaningless one.
  const domImage = /data-delayed-url="([^"]*feedshare[^"]*)"/i.exec(html)?.[1];
  const ogImage = readMeta(html, "og:image");
  const imageUrl = domImage
    ? decodeEntities(domImage)
    : ogImage && ogImage.includes("feedshare")
      ? ogImage
      : null;

  const avatarRaw = /data-delayed-url="([^"]*profile-displayphoto[^"]*)"/i.exec(
    html,
  )?.[1];

  const reactionsRaw = /data-num-reactions="(\d+)"/.exec(html)?.[1];

  return {
    urn: canonicalUrn,
    permalink:
      readMeta(html, "og:url") ??
      `https://www.linkedin.com/feed/update/${canonicalUrn}`,
    text,
    imageUrl,
    author: {
      name: readText(
        html,
        /data-tracking-control-name="public_post_embed_feed-actor-name"[^>]*>([\s\S]*?)<\/a>/i,
      ),
      headline: readText(
        html,
        /<p class="!text-xs[^"]*truncate"[^>]*>([\s\S]*?)<\/p>/i,
      ),
      avatarUrl: avatarRaw ? decodeEntities(avatarRaw) : null,
      profileUrl:
        /href="(https:\/\/[a-z.]*linkedin\.com\/(?:in|company|school)\/[^"?]+)/i
          .exec(html)?.[1] ?? null,
    },
    relativeTime: readText(html, /<time[^>]*>([\s\S]*?)<\/time>/i),
    reactions: reactionsRaw ? Number(reactionsRaw) : null,
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Fetch + parse a public LinkedIn post.
 *
 * The upstream sends `cache-control: no-store`, so we set an explicit
 * `next.revalidate` to keep this off LinkedIn's servers on every page view.
 * Throws on a non-OK response so the caller can decide how to degrade.
 */
export async function fetchLinkedInEmbedPost(
  input: string = DEFAULT_FEATURED_URN,
  revalidateSeconds = 3600,
): Promise<LinkedInEmbedPost | null> {
  const urn = normalizeUrn(input);
  if (!urn) throw new Error(`Not a valid LinkedIn post URN: ${input}`);

  const res = await fetch(buildEmbedUrl(urn), {
    headers: {
      // The endpoint is public, but a browser-ish UA avoids being served a
      // stripped-down or bot-challenged variant of the page.
      "user-agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
        "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      accept: "text/html,application/xhtml+xml",
    },
    next: { revalidate: revalidateSeconds },
  });

  if (!res.ok) {
    throw new Error(`LinkedIn embed responded ${res.status}`);
  }

  return parseEmbedHtml(await res.text(), urn);
}

/**
 * Hydrate several curated URNs at once, preserving input order.
 *
 * Individual failures are dropped rather than thrown: one deleted or
 * unavailable post shouldn't blank the whole feed. Requests run in parallel —
 * they're independent, and each is served from the fetch cache after the first
 * hit, so a warm feed costs no upstream calls at all.
 */
export async function fetchLinkedInEmbedPosts(
  inputs: string[],
  revalidateSeconds = 3600,
): Promise<LinkedInEmbedPost[]> {
  const results = await Promise.allSettled(
    inputs.map((input) => fetchLinkedInEmbedPost(input, revalidateSeconds)),
  );

  return results.flatMap((result, index) => {
    if (result.status === "rejected") {
      console.warn(
        `LinkedIn post ${inputs[index]} could not be loaded:`,
        result.reason instanceof Error ? result.reason.message : result.reason,
      );
      return [];
    }
    return result.value ? [result.value] : [];
  });
}
