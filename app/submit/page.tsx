import { redirect } from "next/navigation";
import { getUserId } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { SubmitForm } from "@/components/SubmitForm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Feature 3 — submission page. Must be signed in (so we can attribute the
 * submission and its feedback to a user), so anonymous visitors are redirected
 * to sign-in first.
 */
export default async function SubmitPage() {
  const userId = await getUserId();
  if (!userId) redirect("/sign-in");

  return (
    <div style={{ minHeight: "100vh" }}>
      <PageHeader
        title="Submit a Story"
        subtitle="Share news with the E-Cell community. Submissions are reviewed before they go live."
      />
      <SubmitForm />
    </div>
  );
}
