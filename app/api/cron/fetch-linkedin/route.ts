import { NextResponse } from "next/server";
import { ingestLinkedIn } from "@/lib/linkedin";

// fetch + @libsql/client need the Node.js runtime (not Edge).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Cron endpoint: pulls the E-Cell's latest LinkedIn posts into Turso as blog
 * articles. Mirrors app/api/cron/fetch-news — same CRON_SECRET bearer check so
 * only Vercel Cron (or you, with the header) can trigger it.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const result = await ingestLinkedIn();
    return NextResponse.json(result, { status: result.ok ? 200 : 502 });
  } catch (error) {
    console.error("Cron LinkedIn ingest failed:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    );
  }
}
