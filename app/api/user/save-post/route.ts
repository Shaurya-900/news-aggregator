import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { getSavedArticleIds, toggleSavedPost } from "@/lib/db";

// @libsql/client needs the Node.js runtime.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET  /api/user/save-post  → { ids: string[] }
 * The ids of every article this user has saved. The feed calls this once on
 * load to light up the right bookmark icons.
 */
export async function GET() {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const ids = await getSavedArticleIds(userId);
  return NextResponse.json({ ids: [...ids] });
}

/**
 * POST /api/user/save-post  body: { articleId: number }  → { saved: boolean }
 * Toggles the bookmark. Returns the resulting state so the UI can update.
 */
export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const articleId = Number(body?.articleId);
  if (!Number.isInteger(articleId) || articleId <= 0) {
    return NextResponse.json({ error: "Invalid articleId" }, { status: 400 });
  }

  const saved = await toggleSavedPost(userId, articleId);
  return NextResponse.json({ saved });
}
