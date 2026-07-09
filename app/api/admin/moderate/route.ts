import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { setArticleStatus } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/admin/moderate — approve or reject a pending submission.
 * Body: { articleId: number, action: "approve" | "reject" }.
 * Admin-only: rejects non-admins with 403 even if they're signed in.
 */
export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const articleId = Number(body?.articleId);
  const action = String(body?.action ?? "");

  if (!Number.isInteger(articleId) || articleId <= 0) {
    return NextResponse.json({ error: "Invalid articleId" }, { status: 400 });
  }
  if (action !== "approve" && action !== "reject") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const status = action === "approve" ? "APPROVED" : "REJECTED";
  const updated = await setArticleStatus(articleId, status);
  if (!updated) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, status });
}
