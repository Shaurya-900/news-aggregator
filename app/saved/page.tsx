import { redirect } from "next/navigation";
import { getUserId } from "@/lib/auth";
import { getSavedArticles } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { FeedLayout } from "@/components/FeedLayout";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Feature 1 — a signed-in user's bookmarked articles. Guarded server-side: an
 * anonymous visitor is bounced to sign-in before any data is read.
 */
export default async function SavedPage() {
  const userId = await getUserId();
  if (!userId) redirect("/sign-in");

  const articles = await getSavedArticles(userId);

  return (
    <div style={{ minHeight: "100vh" }}>
      <PageHeader
        title="Saved Stories"
        subtitle="Articles you've bookmarked to read later."
      />
      <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "0 0 2rem" }}>
        <FeedLayout articles={articles} />
      </main>
    </div>
  );
}
