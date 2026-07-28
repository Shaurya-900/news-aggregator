import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { addSiteFeedback } from "@/lib/db";

// @libsql/client needs the Node.js runtime.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Matches the 1–10 slider the admin dashboard already averages over. */
const MIN_RATING = 1;
const MAX_RATING = 10;
/** Long enough for a real feature request, short enough not to be a payload. */
const MAX_MESSAGE = 2000;

/**
 * POST { rating?: number, message?: string } — site feedback from the review
 * pop-up.
 *
 * Deliberately open to signed-out visitors: most readers here never sign in,
 * and they're exactly the people whose opinion of the site we don't otherwise
 * hear. The user id is recorded when there is one, so signed-in feedback can
 * still be traced back.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const rawRating = (body as { rating?: unknown }).rating;
  const rawMessage = (body as { message?: unknown }).message;

  let rating: number | null = null;
  if (rawRating != null) {
    const n = Number(rawRating);
    if (!Number.isInteger(n) || n < MIN_RATING || n > MAX_RATING) {
      return NextResponse.json(
        { error: `rating must be an integer ${MIN_RATING}-${MAX_RATING}` },
        { status: 400 },
      );
    }
    rating = n;
  }

  const message =
    typeof rawMessage === "string" ? rawMessage.trim().slice(0, MAX_MESSAGE) : "";

  // Something has to have been said. An empty submission is a no-op, not an
  // error worth surfacing to the reader, but it shouldn't reach the database.
  if (rating == null && message.length === 0) {
    return NextResponse.json(
      { error: "Provide a rating or a message" },
      { status: 400 },
    );
  }

  try {
    // Signed-out readers are welcome here; getUserId() simply returns null.
    const userId = await getUserId().catch(() => null);
    await addSiteFeedback({ userId, rating, message });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/feedback failed:", error);
    return NextResponse.json(
      { error: "Could not save feedback." },
      { status: 500 },
    );
  }
}
