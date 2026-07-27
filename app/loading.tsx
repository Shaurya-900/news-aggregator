"use client";

import { useState } from "react";
import { GlassHeader } from "@/components/GlassHeader";
import { FeedSkeleton } from "@/components/FeedSkeleton";

/**
 * Route-level fallback, shown while the server renders the feed.
 *
 * Replaces the old full-screen masthead splash. That splash existed because
 * the page mounted empty and fetched its own data, so there was a real
 * multi-second gap to fill. With the feed server-rendered and cached for five
 * minutes, this fallback is usually on screen for a fraction of a second — and
 * a full-screen takeover that flashes on and off in 100ms reads as a glitch,
 * where placeholders in the real layout just read as "still setting the page".
 *
 * Keeping the actual GlassHeader (rather than a fake bar) means the masthead,
 * search box and section nav don't move at all when the real content swaps in;
 * only the story area fills. GlassHeader's own DEFAULT_SECTIONS supplies the
 * chips, since the real category list is derived from articles we don't have
 * yet.
 */
export default function Loading() {
  // Local state purely so the search box behaves normally in the unlikely
  // event someone reaches it before the feed lands.
  const [query, setQuery] = useState("");

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100dvh",
        overflow: "hidden",
      }}
    >
      <GlassHeader query={query} onQueryChange={setQuery} />
      <main style={{ flex: 1, overflowY: "auto", minWidth: 0 }} className="w-full">
        <FeedSkeleton />
      </main>
    </div>
  );
}
