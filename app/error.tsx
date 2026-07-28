"use client";

import { useEffect } from "react";
import { FeedError } from "@/components/FeedError";

/**
 * Route-level error boundary.
 *
 * Now that pages read the database during render instead of fetching from the
 * client, a failed read throws on the server rather than landing in a
 * component's catch block. This is where that surfaces — and `reset()` re-runs
 * the failed render, so the "Try again" button still does something real
 * instead of just reloading the tab.
 *
 * Not caching the failure is deliberate: app/page.tsx has `revalidate = 300`,
 * so swallowing a transient Turso outage into a rendered "no stories" state
 * would have pinned that empty page in the CDN for five minutes.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Page render failed:", error);
  }, [error]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        minHeight: "100dvh",
        padding: "0 1.5rem",
      }}
    >
      <FeedError onRetry={reset} />
    </div>
  );
}
