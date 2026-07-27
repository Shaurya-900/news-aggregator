import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticleByUrl } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { Footer } from "@/components/Footer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Per-story link metadata.
 *
 * Without this every story inherited the root layout's title and description,
 * so a shared link previewed as the generic site blurb regardless of what the
 * story actually was. The og:image itself is contributed automatically by the
 * sibling opengraph-image.tsx.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleByUrl(`/story/${slug}`).catch(() => null);

  if (!article || article.status !== "APPROVED") {
    return { title: "Story not found — E-Cell Gazette" };
  }

  // og:description is truncated by every platform anyway; 160 chars is the
  // widely-quoted safe length.
  const summary = (article.summary ?? "").replace(/\s+/g, " ").trim();
  const description =
    summary.length > 160 ? `${summary.slice(0, 157).trimEnd()}…` : summary;

  return {
    title: `${article.title} — E-Cell Gazette`,
    description,
    openGraph: {
      type: "article",
      title: article.title,
      description,
      siteName: "E-Cell Gazette",
      publishedTime: article.published_date,
      url: `/story/${slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description,
    },
  };
}

/**
 * Internal story page for user-written submissions (which have no external URL).
 * The article's url is /story/<slug>; we look it up by that path. Only APPROVED
 * stories are viewable — pending/rejected ones 404 for the public.
 */
export default async function StoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getArticleByUrl(`/story/${slug}`);

  if (!article || article.status !== "APPROVED") {
    notFound();
  }

  const date = new Date(article.published_date);
  const dateLabel = Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <PageHeader title="Community Story" />
      <article
        style={{
          maxWidth: "720px",
          margin: "2rem auto",
          padding: "0 1.5rem",
          display: "flex",
          flexDirection: "column",
          gap: "1.25rem",
          flex: 1,
          width: "100%",
        }}
      >
        <div
          style={{
            fontFamily: "var(--font-label)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--ink-60)",
          }}
        >
          {article.source}
          {dateLabel && ` · ${dateLabel}`} · {article.categories?.join(" / ")}
        </div>

        <h1
          style={{
            fontFamily: "var(--font-headline)",
            fontSize: "clamp(1.6rem, 4vw, 2.4rem)",
            fontWeight: 700,
            lineHeight: 1.15,
            color: "var(--ink)",
            margin: 0,
          }}
        >
          {article.title}
        </h1>

        {article.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={article.image}
            alt={article.title}
            style={{ width: "100%", height: "auto", borderRadius: "2px" }}
          />
        )}

        <div
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "16px",
            lineHeight: 1.7,
            color: "var(--ink-80)",
            whiteSpace: "pre-wrap",
          }}
        >
          {article.summary}
        </div>
      </article>
      <Footer />
    </div>
  );
}
