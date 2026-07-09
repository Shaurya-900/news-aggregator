import { auth, currentUser } from "@clerk/nextjs/server";

/**
 * Auth helpers, thin wrappers over Clerk so route handlers and pages don't each
 * re-implement the same checks.
 *
 * "Who is signed in?" is Clerk's `userId` — an opaque string like "user_2ab…".
 * We use that string as the foreign key in our own tables (saved_posts,
 * feedback, articles.submitted_by); Clerk owns the actual profile/email.
 */

/** The signed-in user's Clerk id, or null if the request is anonymous. */
export async function getUserId(): Promise<string | null> {
  const { userId } = await auth();
  return userId;
}

/**
 * Is the current user an E-Cell admin?
 *
 * An admin is simply a Clerk user whose **public metadata** contains
 * `{ "role": "admin" }`. You set this once per person in the Clerk dashboard
 * (Users → pick the user → Metadata → Public), so no admin table is needed.
 */
export async function isAdmin(): Promise<boolean> {
  const user = await currentUser();
  if (!user) return false;
  return (user.publicMetadata?.role as string | undefined) === "admin";
}
