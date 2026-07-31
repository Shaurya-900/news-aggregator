import type { Article, Category } from "./types";
import { getSiteUrl } from "./site-url";

/** How far back the digest looks, matched to the weekly send cadence. */
const WINDOW_DAYS = 7;
/** Keep the email short enough to actually get read. */
const MAX_STORIES = 8;

/**
 * Pick this subscriber's stories for the week.
 *
 * Unlike the in-app For You tab (which re-orders the whole feed so a reader
 * never sees an empty page), a digest is filtered, not re-ordered: an email
 * titled "your weekly Funding digest" that's mostly Leadership stories with
 * one Funding piece on top would feel like a bait-and-switch the moment it's
 * opened. Silence (no email — see shouldSkipDigest) is the honest response to
 * "nothing matched," not padding with topics they didn't choose.
 *
 * Sorted by recency only. All candidates already match, so the interest
 * weighting in lib/ranking.ts (tuned to make a topic match outrank a
 * non-match) has nothing left to do here — recency is what a reader
 * skimming a digest actually expects.
 */
export function selectDigestArticles(
  articles: Article[],
  interests: ReadonlySet<Category>,
  now = Date.now(),
): Article[] {
  if (interests.size === 0) return [];

  const cutoff = now - WINDOW_DAYS * 24 * 60 * 60 * 1000;
  const matching = articles.filter((a) => {
    const publishedAt = Date.parse(a.published_date);
    if (Number.isNaN(publishedAt) || publishedAt < cutoff) return false;
    return a.categories?.some((c) => interests.has(c));
  });

  matching.sort(
    (a, b) => Date.parse(b.published_date) - Date.parse(a.published_date),
  );
  return matching.slice(0, MAX_STORIES);
}

/** Nothing to say this week — don't send an empty envelope. */
export function shouldSkipDigest(articles: Article[]): boolean {
  return articles.length === 0;
}

export interface DigestEmail {
  subject: string;
  html: string;
  text: string;
}

/**
 * Render the digest as both HTML and plain text.
 *
 * Deliberately plain markup with inline styles and no custom fonts — most
 * inboxes strip <style> blocks and ignore @font-face, so the site's Fraunces/
 * Source Serif branding would silently fall back anyway. A plain-text part is
 * included because some readers (and most spam filters) weight its presence.
 */
export function renderDigestEmail(
  articles: Article[],
  interests: Category[],
  unsubscribeToken: string,
): DigestEmail {
  const siteUrl = getSiteUrl();
  const unsubscribeUrl = `${siteUrl}/api/digest/unsubscribe?token=${unsubscribeToken}`;
  const topicList = interests.join(", ");

  const subject =
    articles.length === 1
      ? `1 new story in ${topicList}`
      : `${articles.length} new stories in ${topicList}`;

  const rows = articles
    .map((a) => {
      const date = new Date(a.published_date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      return `
        <tr>
          <td style="padding: 18px 0; border-bottom: 1px solid #e2e6f0;">
            <div style="font-family: Georgia, 'Times New Roman', serif; font-size: 17px; font-weight: 700; color: #0f1b3d; line-height: 1.35;">
              <a href="${a.url}" style="color: #0f1b3d; text-decoration: none;">${escapeHtml(a.title)}</a>
            </div>
            <div style="font-family: Arial, sans-serif; font-size: 11px; letter-spacing: 0.05em; text-transform: uppercase; color: #6b7494; margin-top: 6px;">
              ${escapeHtml(a.source)} &middot; ${date}
            </div>
            ${
              a.summary
                ? `<div style="font-family: Georgia, serif; font-size: 14px; color: #3c4260; line-height: 1.5; margin-top: 8px;">${escapeHtml(truncate(a.summary, 160))}</div>`
                : ""
            }
          </td>
        </tr>`;
    })
    .join("");

  const html = `<!doctype html>
<html>
  <body style="margin: 0; padding: 0; background: #f5f7fc;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: #f5f7fc;">
      <tr>
        <td align="center" style="padding: 32px 16px;">
          <table role="presentation" width="100%" style="max-width: 560px; background: #ffffff; border: 1px solid #d6dcee;">
            <tr>
              <td style="padding: 24px 28px; border-bottom: 3px solid #376ff4;">
                <div style="font-family: Georgia, serif; font-size: 22px; font-weight: 700; color: #0f1b3d;">E-Cell Gazette</div>
                <div style="font-family: Arial, sans-serif; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: #376ff4; margin-top: 4px;">Your weekly digest — ${escapeHtml(topicList)}</div>
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 28px 4px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  ${rows}
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding: 20px 28px 28px;">
                <a href="${siteUrl}" style="display: inline-block; padding: 10px 20px; background: #0f1b3d; color: #ffffff; font-family: Arial, sans-serif; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; text-decoration: none;">Read more on the Gazette</a>
              </td>
            </tr>
            <tr>
              <td style="padding: 16px 28px; background: #f5f7fc; border-top: 1px solid #e2e6f0;">
                <div style="font-family: Arial, sans-serif; font-size: 11px; color: #8890ab; line-height: 1.6;">
                  You're getting this because you subscribed to the E-Cell Gazette weekly digest for ${escapeHtml(topicList)}.
                  <a href="${unsubscribeUrl}" style="color: #376ff4;">Unsubscribe</a>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `E-CELL GAZETTE — your weekly digest (${topicList})`,
    "",
    ...articles.map(
      (a) => `${a.title}\n${a.source}\n${a.url}\n`,
    ),
    `Read more: ${siteUrl}`,
    "",
    `Unsubscribe: ${unsubscribeUrl}`,
  ].join("\n");

  return { subject, html, text };
}

function truncate(s: string, max: number): string {
  return s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
