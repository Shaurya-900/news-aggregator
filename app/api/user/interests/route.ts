import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { getUserInterests, setUserInterests } from "@/lib/db";
import { CATEGORIES, type Category } from "@/lib/types";

// @libsql/client needs the Node.js runtime.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The reader's chosen topics, fetched by the feed after hydration.
 *
 * This lives in its own per-user route rather than in the page payload on
 * purpose: app/page.tsx is statically cached and shared by every visitor, so
 * baking one reader's interests into it would leak them to everyone and
 * destroy the cache. Keeping personalisation on a separate authenticated
 * request is what lets the feed stay static *and* be personalised.
 */
export async function GET() {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const interests = await getUserInterests(userId);
  return NextResponse.json({ interests });
}

/** Valid, non-"All" categories — "All" is a UI filter, not a real topic. */
const VALID: ReadonlySet<string> = new Set<string>([
  ...CATEGORIES.filter((c) => c !== "All"),
  "General",
]);

/**
 * PUT { interests: Category[] } — replaces the reader's topics wholesale.
 * An empty array is valid and means "clear them".
 */
export async function PUT(request: Request) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const raw = body?.interests;

  if (!Array.isArray(raw)) {
    return NextResponse.json(
      { error: "Expected { interests: string[] }" },
      { status: 400 },
    );
  }

  // Reject unknown categories rather than silently dropping them — a typo
  // should be a visible 400, not a topic that mysteriously never saves.
  const invalid = raw.filter((c) => typeof c !== "string" || !VALID.has(c));
  if (invalid.length > 0) {
    return NextResponse.json(
      { error: `Unknown categories: ${invalid.join(", ")}` },
      { status: 400 },
    );
  }

  // Bound the request so a crafted body can't insert thousands of rows.
  if (raw.length > VALID.size) {
    return NextResponse.json({ error: "Too many categories" }, { status: 400 });
  }

  await setUserInterests(userId, raw as Category[]);
  return NextResponse.json({ interests: [...new Set(raw)] });
}
