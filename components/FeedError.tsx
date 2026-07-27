// No "use client" directive: this is only ever imported by app/page.tsx, which
// is already a client component, so it's part of the client graph either way.
// Marking it as its own client entry point would make Next treat `onRetry` as a
// cross-boundary prop and demand it be serializable.
import { RotateCw } from "lucide-react";

/**
 * Shown when the feed request fails outright.
 *
 * Deliberately not an EmptyState: that component's CTA is a <Link> to another
 * page, and the only useful action here is "try the same request again"
 * without a navigation. A dead feed used to fail silently into an empty page
 * (the fetch error only reached the console), which read as "there is no news"
 * rather than "we couldn't reach the newsroom".
 */
export function FeedError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      style={{
        display: "grid",
        placeItems: "center",
        textAlign: "center",
        gap: "0.9rem",
        maxWidth: "460px",
        margin: "3.5rem auto",
        padding: "2.75rem 2rem",
        border: "1px solid var(--rule)",
        background: "var(--paper)",
      }}
    >
      <h2
        style={{
          fontFamily: "var(--font-headline)",
          fontSize: "1.35rem",
          fontWeight: 600,
          color: "var(--headline)",
          margin: 0,
        }}
      >
        The wire went quiet
      </h2>
      <p
        style={{
          fontFamily: "var(--font-body)",
          fontSize: "14px",
          lineHeight: 1.55,
          color: "var(--ink-60)",
          margin: 0,
        }}
      >
        We couldn&apos;t load today&apos;s stories. This is usually a temporary
        connection problem — try again in a moment.
      </p>
      <button
        type="button"
        onClick={onRetry}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.45rem",
          marginTop: "0.4rem",
          padding: "0.5rem 1.2rem",
          background: "#0f1b3d",
          color: "#fff",
          fontFamily: "var(--font-label)",
          fontSize: "11px",
          fontWeight: 600,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          cursor: "pointer",
          border: "none",
        }}
      >
        <RotateCw size={13} aria-hidden="true" />
        Try again
      </button>
    </div>
  );
}
