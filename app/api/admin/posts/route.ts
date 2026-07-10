import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { adminCreatePost, getAllArticles, softDeleteArticle } from "@/lib/db";
import { CATEGORIES, type Category } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Valid concrete categories a post can be filed under (the filter chips minus "All").
const VALID_CATEGORIES = new Set<string>([
  ...CATEGORIES.filter((c) => c !== "All"),
  "General",
]);

/** GET — the admin master list: every post, any status, newest first. */
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const posts = await getAllArticles();
  return NextResponse.json({ posts });
}

/**
 * POST — admin manually adds a post.
 * Body: { title, url, source, category, summary, imageUrl?, isHighlight? }.
 */
export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const title = String(body?.title ?? "").trim();
  const url = String(body?.url ?? "").trim();
  const source = String(body?.source ?? "").trim();
  const summary = String(body?.summary ?? "").trim();
  const category = String(body?.category ?? "General");
  const imageUrl = String(body?.imageUrl ?? "").trim() || null;
  const isHighlight = Boolean(body?.isHighlight);

  if (!title || !url || !source || !summary) {
    return NextResponse.json(
      { error: "Title, source URL, source name, and summary are required." },
      { status: 400 },
    );
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error();
  } catch {
    return NextResponse.json({ error: "URL must be a valid http(s) link." }, { status: 400 });
  }
  if (imageUrl) {
    try {
      const parsedImage = new URL(imageUrl);
      if (parsedImage.protocol !== "http:" && parsedImage.protocol !== "https:") throw new Error();
    } catch {
      return NextResponse.json({ error: "Image URL must be a valid http(s) link." }, { status: 400 });
    }
  }
  if (!VALID_CATEGORIES.has(category)) {
    return NextResponse.json({ error: "Unknown category." }, { status: 400 });
  }

  const id = await adminCreatePost({
    title,
    url,
    source,
    summary,
    categories: [category as Category],
    image_url: imageUrl,
    isHighlight,
  });

  if (id === null) {
    return NextResponse.json({ error: "That URL already exists." }, { status: 409 });
  }
  return NextResponse.json({ ok: true, id }, { status: 201 });
}

/** DELETE /api/admin/posts?id=123 — soft-delete (flip to REJECTED). */
export async function DELETE(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const ok = await softDeleteArticle(id);
  if (!ok) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
