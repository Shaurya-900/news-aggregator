import { redirect } from "next/navigation";
import { getUserId, isAdmin } from "@/lib/auth";
import {
  getAllArticles,
  getFeedbackAnalytics,
  getLinkedInFeedEntries,
  getPendingArticles,
  getRecentIngestRuns,
} from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { AdminDashboard } from "@/components/AdminDashboard";
import { Footer } from "@/components/Footer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Feature 3 — admin moderation dashboard. Two-step guard:
 *   1. not signed in → redirect to sign-in
 *   2. signed in but not an admin → show a forbidden notice (no data leaks)
 * Only an admin reaches getPendingArticles().
 */
export default async function AdminPage() {
  const userId = await getUserId();
  if (!userId) redirect("/sign-in");

  if (!(await isAdmin())) {
    return (
      <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
        <PageHeader title="Admin" />
        <p
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "14px",
            color: "var(--ink-60)",
            textAlign: "center",
            padding: "4rem 1.5rem",
            flex: 1,
          }}
        >
          You don't have access to this page. If you're an E-Cell admin, ask for
          the <code>admin</code> role to be set on your account.
        </p>
        <Footer />
      </div>
    );
  }

  const [pending, allPosts, feedback, linkedIn, ingestRuns] = await Promise.all([
    getPendingArticles(),
    getAllArticles(),
    getFeedbackAnalytics(),
    getLinkedInFeedEntries(100),
    getRecentIngestRuns(8),
  ]);

  // Seamless single-scroll shell: the dashboard lays its panels out in two
  // flowing columns (one column on mobile) that grow to fit their content, and
  // the whole page scrolls as one — no fixed-height quadrants or inner scroll
  // boxes.
  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <PageHeader
        title="Admin Dashboard"
        subtitle="Add posts, review submissions, and read feedback — all in one place."
      />
      <div style={{ flex: 1 }}>
        <AdminDashboard
          initialPending={pending}
          initialPosts={allPosts}
          initialFeedback={feedback}
          initialLinkedIn={linkedIn}
          initialIngestRuns={ingestRuns}
        />
      </div>
      <Footer />
    </div>
  );
}
