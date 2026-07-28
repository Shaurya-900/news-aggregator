import { NextResponse } from "next/server";
import { isAdmin, getUserId } from "@/lib/auth";
import {
  addLinkedInFeedEntry,
  deleteLinkedInFeedEntry,
  getLinkedInFeedEntries,
} from "@/lib/db";
import { fetchLinkedInEmbedPost, normalizeUrn } from "@/lib/linkedin-embed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET — the curated feed as stored, for the admin list. */
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const entries = await getLinkedInFeedEntries(100);
  return NextResponse.json({ entries });
}

/**
 * POST — add a post to the curated feed.
 * Body: { url, note?, position? } where `url` is any LinkedIn post URL or URN.
 *
 * The URN is verified against LinkedIn's embed endpoint before it's stored, so
 * a typo or a private post is rejected at paste time rather than silently
 * becoming a gap in the feed.
 */
export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const raw = String(body?.url ?? "").trim();
  const note = String(body?.note ?? "").trim() || null;
  const position = Number.isFinite(Number(body?.position))
    ? Number(body.position)
    : 0;

  if (!raw) {
    return NextResponse.json(
      { error: "Paste a LinkedIn post URL." },
      { status: 400 },
    );
  }

  const urn = normalizeUrn(raw);
  if (!urn) {
    return NextResponse.json(
      {
        error:
          "That doesn't contain a LinkedIn post id. Use the post's own URL — it looks like …-activity-7484633102808403968-abcd.",
      },
      { status: 400 },
    );
  }

  // Confirm the post is actually readable before committing it to the feed.
  let preview;
  try {
    preview = await fetchLinkedInEmbedPost(urn);
  } catch (error) {
    console.error("LinkedIn verification failed:", error);
    return NextResponse.json(
      { error: "Couldn't reach LinkedIn to verify that post. Try again." },
      { status: 502 },
    );
  }

  if (!preview) {
    return NextResponse.json(
      { error: "LinkedIn returned no content for that post — is it public?" },
      { status: 400 },
    );
  }

  const id = await addLinkedInFeedEntry({
    urn: preview.urn,
    note,
    position,
    addedBy: await getUserId(),
  });

  if (id === null) {
    return NextResponse.json(
      { error: "That post is already in the feed." },
      { status: 409 },
    );
  }

  return NextResponse.json({ ok: true, id, post: preview }, { status: 201 });
}

/** DELETE /api/admin/linkedin?id=123 — remove a post from the curated feed. */
export async function DELETE(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const ok = await deleteLinkedInFeedEntry(id);
  if (!ok) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
