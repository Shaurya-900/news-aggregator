import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { getUserId } from "@/lib/auth";
import {
  getDigestSubscription,
  getUserInterests,
  subscribeToDigest,
  unsubscribeFromDigestByUserId,
} from "@/lib/db";

// @libsql/client needs the Node.js runtime.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Is the signed-in reader currently subscribed to the weekly digest? */
export async function GET() {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const subscription = await getDigestSubscription(userId);
  return NextResponse.json({ subscribed: subscription !== null });
}

/**
 * POST — subscribe the signed-in reader using their *current* For You topics
 * and their Clerk-verified email.
 *
 * Requires at least one interest chosen first: a digest with no topics to
 * filter by has nothing to send, and the UI disables the toggle until then
 * anyway — this is the server-side half of that same rule, since the request
 * could otherwise be replayed with an empty interest set.
 */
export async function POST() {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const interests = await getUserInterests(userId);
  if (interests.length === 0) {
    return NextResponse.json(
      { error: "Pick at least one topic before subscribing to the digest." },
      { status: 400 },
    );
  }

  const user = await currentUser();
  const email =
    user?.emailAddresses.find((e) => e.id === user.primaryEmailAddressId)
      ?.emailAddress ?? user?.emailAddresses[0]?.emailAddress;

  if (!email) {
    // Shouldn't happen for a Clerk account in normal use, but a route that
    // can't get an address to send to isn't safe to silently "succeed".
    return NextResponse.json(
      { error: "Couldn't find a verified email on your account." },
      { status: 400 },
    );
  }

  await subscribeToDigest(userId, email);
  return NextResponse.json({ subscribed: true });
}

/** Self-service unsubscribe from account settings, no token needed. */
export async function DELETE() {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await unsubscribeFromDigestByUserId(userId);
  return NextResponse.json({ subscribed: false });
}
