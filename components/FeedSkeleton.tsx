/**
 * Placeholder feed shown while the real articles are still being fetched.
 *
 * Deliberately mirrors FeedLayout's structure — the 24% sidebar plus the
 * 55/45 split on desktop, a single stack on mobile — so when the data lands
 * the page fills in rather than re-laying itself out. Purely presentational:
 * no props, no state, no motion library (CSS shimmer only, see `.gz-skel` in
 * globals.css), so it costs almost nothing to render.
 */

const SECTION_LABEL: React.CSSProperties = {
  fontFamily: "var(--font-label)",
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--ink-40)",
  marginBottom: "0.85rem",
  paddingBottom: "0.5rem",
  borderBottom: "1px solid var(--rule-strong)",
  display: "block",
};

/** One grey bar. `w` accepts any CSS width so callers can ragged-edge the text. */
function Bar({ w = "100%", h = 10 }: { w?: string; h?: number }) {
  return <div className="gz-skel" style={{ width: w, height: h }} />;
}

/** A story card placeholder: image plate, kicker, two headline lines, standfirst. */
function CardSkeleton({ image = true }: { image?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
      {image && <div className="gz-skel" style={{ width: "100%", aspectRatio: "16 / 10" }} />}
      <Bar w="30%" h={9} />
      <Bar w="95%" h={16} />
      <Bar w="72%" h={16} />
      <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginTop: "0.2rem" }}>
        <Bar />
        <Bar w="88%" />
        <Bar w="54%" />
      </div>
    </div>
  );
}

/** Sidebar entry: no plate, just a rule-separated headline and one line of copy. */
function TextCardSkeleton() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
        paddingBottom: "0.9rem",
        marginBottom: "0.9rem",
        borderBottom: "1px solid var(--rule)",
      }}
    >
      <Bar w="88%" h={13} />
      <Bar w="62%" h={13} />
      <Bar w="40%" h={9} />
    </div>
  );
}

export function FeedSkeleton() {
  return (
    <div style={{ padding: "0 0 2rem" }} aria-hidden="true">
      {/* Mobile — one column, matching FeedLayout's `sm:hidden` stack. */}
      <div className="flex flex-col gap-5 sm:hidden" style={{ padding: "1rem 1.5rem 0" }}>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} style={{ borderTop: i > 0 ? "1px solid var(--rule)" : undefined, paddingTop: i > 0 ? "1rem" : 0 }}>
            <CardSkeleton />
          </div>
        ))}
      </div>

      {/* Desktop — sidebar + 55/45 main grid. */}
      <div className="hidden sm:flex gap-0" style={{ borderTop: "1px solid var(--rule-strong)" }}>
        <aside
          style={{
            width: "24%",
            flexShrink: 0,
            padding: "1.25rem 1.5rem",
            borderRight: "1px solid var(--rule-strong)",
            backgroundColor: "var(--paper-deep)",
          }}
        >
          <span style={SECTION_LABEL}>More Stories</span>
          {Array.from({ length: 5 }, (_, i) => (
            <TextCardSkeleton key={i} />
          ))}
        </aside>

        <main style={{ flex: 1, padding: "1.25rem 1.5rem 1.25rem 1.25rem", minWidth: 0 }}>
          <span style={SECTION_LABEL}>Top Stories</span>
          <div style={{ display: "flex", gap: "2rem", alignItems: "flex-start" }}>
            <div style={{ width: "55%", display: "flex", flexDirection: "column", gap: "2rem", minWidth: 0 }}>
              <CardSkeleton />
              <CardSkeleton />
            </div>
            <div style={{ width: "45%", display: "flex", flexDirection: "column", gap: "2rem", minWidth: 0 }}>
              <CardSkeleton />
              <CardSkeleton />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
