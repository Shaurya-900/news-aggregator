import { getArticles } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { FeedLayout } from "@/components/FeedLayout";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Feature 2 — the E-Cell blog: articles ingested from the E-Cell's LinkedIn
 * (source_type = "linkedin"). Reuses FeedLayout so posts look like any other
 * story. Public, so no auth guard.
 */
export default async function BlogPage() {
  const articles = await getArticles({ sourceTypes: ["linkedin"] });

  return (
    <div style={{ minHeight: "100vh" }}>
      <PageHeader
        title="From the E-Cell"
        subtitle="The latest posts from our LinkedIn, in one place."
      />
      <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "0 0 2rem" }}>
        <FeedLayout articles={articles} />
      </main>
    </div>
  );
}
