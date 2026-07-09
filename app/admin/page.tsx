import { redirect } from "next/navigation";
import { getUserId, isAdmin } from "@/lib/auth";
import {
  getAllArticles,
  getFeedbackAnalytics,
  getPendingArticles,
} from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { AdminDashboard } from "@/components/AdminDashboard";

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
      <div style={{ minHeight: "100vh" }}>
        <PageHeader title="Admin" />
        <p
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "14px",
            color: "var(--ink-60)",
            textAlign: "center",
            padding: "4rem 1.5rem",
          }}
        >
          You don't have access to this page. If you're an E-Cell admin, ask for
          the <code>admin</code> role to be set on your account.
        </p>
      </div>
    );
  }

  const [pending, allPosts, feedback] = await Promise.all([
    getPendingArticles(),
    getAllArticles(),
    getFeedbackAnalytics(),
  ]);

  // Full-height, no-scroll 2x2 quadrant shell — but only at desktop widths.
  // On mobile the 4 panels stack in one column; forcing 100vh+hidden there
  // would clip the bottom panels with no way to reach them, so mobile falls
  // back to normal page scroll (see AdminDashboard's responsive grid).
  return (
    <div className="flex flex-col lg:h-screen lg:overflow-hidden">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Add posts, review submissions, and read feedback — all on one screen."
      />
      <div className="lg:flex-1 lg:min-h-0">
        <AdminDashboard
          initialPending={pending}
          initialPosts={allPosts}
          initialFeedback={feedback}
        />
      </div>
    </div>
  );
}
