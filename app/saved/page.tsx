import { redirect } from "next/navigation";
import { Bookmark } from "lucide-react";
import { getUserId } from "@/lib/auth";
import { getSavedArticles } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { NewsCard } from "@/components/NewsCard";
import { EmptyState } from "@/components/EmptyState";
import { Footer } from "@/components/Footer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Feature 1 — a signed-in user's bookmarked articles. Guarded server-side: an
 * anonymous visitor is bounced to sign-in before any data is read.
 *
 * Bookmarks render as a plain responsive card grid (not the home feed's 3-column
 * editorial split, which was built for a full paper and left a saved list looking
 * sparse and lopsided).
 */
export default async function SavedPage() {
  const userId = await getUserId();
  if (!userId) redirect("/sign-in");

  const articles = await getSavedArticles(userId);

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <PageHeader
        title="Saved Stories"
        subtitle="Articles you've bookmarked to read later."
      />
      <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "1.5rem 1.25rem 3rem", width: "100%", flex: 1 }}>
        {articles.length === 0 ? (
          <EmptyState
            icon={<Bookmark style={{ width: 34, height: 34 }} strokeWidth={1.5} />}
            title="Nothing saved yet"
            body="Tap the bookmark icon on any story to keep it here for later."
            cta={{ href: "/", label: "Browse the feed" }}
          />
        ) : (
          <>
            <div
              style={{
                fontFamily: "var(--font-label)",
                fontSize: "11px",
                fontWeight: 600,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--ink-60)",
                paddingBottom: "0.75rem",
                marginBottom: "1.5rem",
                borderBottom: "1px solid var(--rule-strong)",
              }}
            >
              {articles.length} saved {articles.length === 1 ? "story" : "stories"}
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                gap: "0.5rem 2rem",
                alignItems: "start",
              }}
            >
              {articles.map((article, index) => (
                <NewsCard key={article.id} article={article} index={index} />
              ))}
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
