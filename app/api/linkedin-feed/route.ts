import { NextResponse } from "next/server";
import { getLinkedInFeedEntries } from "@/lib/db";
import {
  DEFAULT_FEATURED_URN,
  fetchLinkedInEmbedPosts,
} from "@/lib/linkedin-embed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The curated "E-Cell on LinkedIn" feed, rendered natively.
 *
 * This is what replaced the Elfsight widget. Elfsight was doing the one thing
 * we can't do for free — running authenticated scrapers to discover new posts —
 * so instead an admin curates URNs (see the Editor's Desk) and we hydrate each
 * through LinkedIn's public embed endpoint, which needs no auth or key.
 *
 * On an empty table we fall back to the single default post so the modal is
 * never blank on a fresh database.
 */
export async function GET() {
  try {
    const entries = await getLinkedInFeedEntries();
    const urns = entries.length
      ? entries.map((entry) => entry.urn)
      : [DEFAULT_FEATURED_URN];

    const posts = await fetchLinkedInEmbedPosts(urns);

    return NextResponse.json(
      { posts, curated: entries.length },
      {
        headers: {
          "Cache-Control":
            "public, s-maxage=1800, stale-while-revalidate=86400",
        },
      },
    );
  } catch (error) {
    console.error("LinkedIn feed failed:", error);
    return NextResponse.json(
      { error: "Could not load the LinkedIn feed." },
      { status: 502 },
    );
  }
}
