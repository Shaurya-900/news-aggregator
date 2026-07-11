import { notFound } from "next/navigation";
import { getArticleByUrl } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { Footer } from "@/components/Footer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
