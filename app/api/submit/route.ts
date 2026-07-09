import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { insertSubmission } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/submit — a signed-in user submits a news article for review.
 * Body: { title, content, url, feedback }. All four are required; `feedback`
 * (the mandatory "website feedback" field) is enforced here as well as in the
 * form, so it can't be bypassed by calling the API directly.
 */
export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const title = String(body?.title ?? "").trim();
  const content = String(body?.content ?? "").trim();
  const url = String(body?.url ?? "").trim();
  const feedback = String(body?.feedback ?? "").trim();

  if (!title || !content || !url || !feedback) {
    return NextResponse.json(
      { error: "Title, content, source URL, and feedback are all required." },
      { status: 400 },
    );
  }

  // Reject anything that isn't a real http(s) URL so the feed never links to junk.
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("bad protocol");
    }
  } catch {
    return NextResponse.json(
      { error: "Source URL must be a valid http(s) link." },
      { status: 400 },
    );
  }

  try {
    const articleId = await insertSubmission({
      title,
      content,
      url,
      feedback,
      submittedBy: userId,
    });

    if (articleId === null) {
      return NextResponse.json(
        { error: "That URL has already been submitted." },
        { status: 409 },
      );
    }

    return NextResponse.json({ ok: true, id: articleId }, { status: 201 });
  } catch (error) {
    console.error("POST /api/submit failed:", error);
    return NextResponse.json(
      { error: "Could not save your submission. Please try again." },
      { status: 500 },
    );
  }
}
