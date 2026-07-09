import { getArticles } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { FeedLayout } from "@/components/FeedLayout";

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
    <div style={{ minHeight: "100vh" }}>
      <PageHeader
        title="From the E-Cell"
        subtitle="Every update from the E-Cell — LinkedIn posts and internal stories, in one place."
      />
      <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "0 0 2rem" }}>
        <FeedLayout articles={articles} />
      </main>
    </div>
  );
}
