import { NextResponse } from "next/server";
import { getArticles } from "@/lib/db";
import type { NewsResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/blog — the permanent E-Cell archive: every E-Cell post (LinkedIn +
 * internal), newest first, regardless of whether it's still an active highlight.
 * Same shape as /api/news so the page can reuse FeedLayout unchanged.
 */
export async function GET() {
  try {
    const articles = await getArticles({ sourceTypes: ["linkedin", "ecell"] });

    const payload: NewsResponse = {
      articles,
      count: articles.length,
      generatedAt: new Date().toISOString(),
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error("GET /api/blog failed:", error);
    return NextResponse.json({ error: "Failed to load blog." }, { status: 500 });
  }
}
