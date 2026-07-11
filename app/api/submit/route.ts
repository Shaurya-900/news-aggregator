import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { getUserId } from "@/lib/auth";
import { insertSubmission } from "@/lib/db";
import { CATEGORIES, type Category } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Concrete categories a submission may use (the filter chips minus "All").
const VALID_CATEGORIES = new Set<string>([
  ...CATEGORIES.filter((c) => c !== "All"),
  "General",
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * POST /api/submit — a signed-in user submits a story they wrote themselves.
 * Sent as multipart/form-data (because of the optional image upload).
 * Fields: title, content, source (byline), category, feedback, rating, image?.
 * There's no external URL — we mint an internal /story/<uuid> permalink. The
 * feedback + rating are mandatory and enforced here, not just in the form.
 */
export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Expected form data." }, { status: 400 });
  }

  const title = String(form.get("title") ?? "").trim();
  const content = String(form.get("content") ?? "").trim();
  const source = String(form.get("source") ?? "").trim() || "Community";
  const category = String(form.get("category") ?? "General");
  const feedback = String(form.get("feedback") ?? "").trim();
  const rating = Number(form.get("rating"));
  const image = form.get("image");

  if (!title || !content || !feedback) {
    return NextResponse.json(
      { error: "Title, story, and feedback are all required." },
      { status: 400 },
    );
  }
  if (!Number.isFinite(rating) || rating < 1 || rating > 10) {
    return NextResponse.json(
      { error: "Please give a website rating between 1 and 10." },
      { status: 400 },
    );
  }
  if (!VALID_CATEGORIES.has(category)) {
    return NextResponse.json({ error: "Please choose a valid category." }, { status: 400 });
  }

  // Optional image upload → Vercel Blob. Degrades gracefully: if no Blob store
  // is configured (BLOB_READ_WRITE_TOKEN unset), the story is still saved,
  // just without an image, rather than failing the whole submission.
  let imageUrl: string | null = null;
  if (image instanceof File && image.size > 0) {
    if (!image.type.startsWith("image/")) {
      return NextResponse.json({ error: "Uploaded file must be an image." }, { status: 400 });
    }
    if (image.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image must be 5 MB or smaller." }, { status: 400 });
    }
    try {
      const safeName = image.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const blob = await put(`submissions/${Date.now()}-${safeName}`, image, {
        access: "public",
      });
      imageUrl = blob.url;
    } catch (err) {
      console.warn("Blob upload skipped (is BLOB_READ_WRITE_TOKEN set?):", err);
    }
  }

  try {
    const articleId = await insertSubmission({
      title,
      content,
      source,
      categories: [category as Category],
      imageUrl,
      feedback,
      rating: Math.round(rating),
      submittedBy: userId,
    });

    return NextResponse.json({ ok: true, id: articleId }, { status: 201 });
  } catch (error) {
    console.error("POST /api/submit failed:", error);
    return NextResponse.json(
      { error: "Could not save your submission. Please try again." },
      { status: 500 },
    );
  }
}
