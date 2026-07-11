import { Newspaper } from "lucide-react";
import { getArticles } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { FeedLayout } from "@/components/FeedLayout";
import { EmptyState } from "@/components/EmptyState";
import { Footer } from "@/components/Footer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The E-Cell archive: every E-Cell post (LinkedIn + internal), including ones
 * whose 2-day highlight window has passed. This is the permanent home for
 * E-Cell content — the main feed only *features* them while they're fresh.
 * Reuses FeedLayout so posts look like any other story. Public, no auth guard.
 */
export default async function BlogPage() {
  const articles = await getArticles({ sourceTypes: ["linkedin", "ecell"] });

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <PageHeader
        title="From the E-Cell"
        subtitle="Every update from the E-Cell — LinkedIn posts and internal stories, in one place."
      />
      <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "0 0 2rem", width: "100%", flex: 1 }}>
        {articles.length === 0 ? (
          <EmptyState
            icon={<Newspaper style={{ width: 34, height: 34 }} strokeWidth={1.5} />}
            title="No E-Cell posts yet"
            body="Once the E-Cell publishes on LinkedIn or an admin adds an internal post, it'll appear here."
            cta={{ href: "/", label: "Back to the feed" }}
          />
        ) : (
          <FeedLayout articles={articles} />
        )}
      </main>
      <Footer />
    </div>
  );
}
