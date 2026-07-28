import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ingestFeeds } from "@/lib/ingest";
import { checkCronAuth } from "@/lib/cron-auth";
import { recordIngestRun } from "@/lib/db";

// rss-parser and @libsql/client need the Node.js runtime (not Edge).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Allow time to fetch several feeds in parallel.
export const maxDuration = 60;

/**
 * Cron endpoint: pulls fresh articles from the RSS feeds into Turso.
 *
 * Scheduled from two places, on purpose:
 *   - Vercel Cron (vercel.json) once a day — the Hobby plan's ceiling.
 *   - GitHub Actions (.github/workflows/refresh-feed.yml) every three hours,
 *     which is the actual freshness driver. A news aggregator that updates
 *     once every 24 hours is a newsletter.
 *
 * Both send `Authorization: Bearer <CRON_SECRET>`; see lib/cron-auth.ts.
 * Re-running is always safe — inserts dedupe on the article URL.
 */
export async function GET(request: Request) {
  const denied = checkCronAuth(request);
  if (denied) return denied;

  try {
    const result = await ingestFeeds();

    await recordIngestRun({
      source: "rss",
      ok: result.ok,
      feedsProcessed: result.feedsProcessed,
      itemsSeen: result.itemsSeen,
      inserted: result.inserted,
      skippedExisting: result.skippedExisting,
      errors: result.errors,
      durationMs: result.durationMs,
    });

    // The home page is statically cached for 5 minutes (see app/page.tsx), so
    // without this a story fetched at 12:00 could stay invisible until 12:05.
    // Busting the cache here makes a completed ingest visible immediately.
    if (result.inserted > 0) {
      revalidatePath("/");
    }

    return NextResponse.json(result, {
      status: result.ok ? 200 : 502,
    });
  } catch (error) {
    console.error("Cron ingest failed:", error);
    const message = error instanceof Error ? error.message : "Unknown error";

    await recordIngestRun({
      source: "rss",
      ok: false,
      errors: [{ feed: "(run)", message }],
    });

    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
