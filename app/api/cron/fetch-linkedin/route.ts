import { NextResponse } from "next/server";
import { ingestLinkedIn } from "@/lib/linkedin";
import { checkCronAuth } from "@/lib/cron-auth";
import { recordIngestRun } from "@/lib/db";

// fetch + @libsql/client need the Node.js runtime (not Edge).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Cron endpoint: pulls the E-Cell's latest LinkedIn posts into Turso as blog
 * articles. Mirrors app/api/cron/fetch-news — same CRON_SECRET bearer check,
 * and its outcome lands in the same ingest_runs log so the admin health panel
 * covers both pipelines.
 */
export async function GET(request: Request) {
  const denied = checkCronAuth(request);
  if (denied) return denied;

  try {
    const result = await ingestLinkedIn();

    await recordIngestRun({
      source: "linkedin",
      ok: result.ok,
      itemsSeen: result.fetched,
      inserted: result.inserted,
      skippedExisting: result.skippedExisting,
      errors: result.error ? [{ feed: "linkedin", message: result.error }] : [],
    });

    return NextResponse.json(result, { status: result.ok ? 200 : 502 });
  } catch (error) {
    console.error("Cron LinkedIn ingest failed:", error);
    const message = error instanceof Error ? error.message : "Unknown error";

    await recordIngestRun({
      source: "linkedin",
      ok: false,
      errors: [{ feed: "(run)", message }],
    });

    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
