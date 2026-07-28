import { ImageResponse } from "next/og";
import { getArticleByUrl } from "@/lib/db";
import {
  OG_SIZE,
  OG_CONTENT_TYPE,
  OgCard,
  clampHeadline,
  loadOgAssets,
  ogFonts,
} from "@/lib/og";

// @libsql/client (and the fs reads in lib/og) need the Node.js runtime.
export const runtime = "nodejs";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "E-Cell Gazette story";

/**
 * The preview card a link to this story renders as on WhatsApp, LinkedIn,
 * Slack, X, etc. Next picks this file up by convention and injects the
 * matching <meta property="og:image"> into the page — no manual wiring.
 *
 * Falls back to the site name rather than throwing if the story can't be
 * found: a crawler hitting a rejected or deleted story should still get a
 * valid image instead of a broken one.
 */
export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [article, assets] = await Promise.all([
    getArticleByUrl(`/story/${slug}`).catch(() => null),
    loadOgAssets(),
  ]);

  const live = article && article.status === "APPROVED" ? article : null;

  const date = live ? new Date(live.published_date) : null;
  const dateLabel =
    date && !Number.isNaN(date.getTime())
      ? date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "";

  const kicker = live
    ? [live.categories?.[0] ?? "Community Story", dateLabel]
        .filter(Boolean)
        .join(" · ")
    : "Community Story";

  return new ImageResponse(
    (
      <OgCard
        kicker={kicker}
        headline={clampHeadline(live?.title ?? "Startup news from Shiv Nadar University")}
        logoDataUri={assets.logoDataUri}
      />
    ),
    { ...size, fonts: ogFonts(assets.fraunces, assets.unifraktur) },
  );
}
