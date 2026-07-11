import Link from "next/link";

/**
 * Editorial empty-state block for pages with no content yet (Saved with no
 * bookmarks, Blog with no E-Cell posts). Matches the Gazette look: hairline
 * frame, serif headline, muted body, optional cobalt CTA.
 */
export function EmptyState({
  icon,
  title,
  body,
  cta,
}: {
  icon?: React.ReactNode;
  title: string;
  body: string;
  cta?: { href: string; label: string };
}) {
  return (
    <div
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
      {icon && <div style={{ color: "var(--ink-40)" }}>{icon}</div>}
      <h2
        style={{
          fontFamily: "var(--font-headline)",
          fontSize: "1.35rem",
          fontWeight: 600,
          color: "var(--headline)",
          margin: 0,
        }}
      >
        {title}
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
        {body}
      </p>
      {cta && (
        <Link
          href={cta.href}
          style={{
            marginTop: "0.4rem",
            padding: "0.5rem 1.2rem",
            background: "#0f1b3d",
            color: "#fff",
            fontFamily: "var(--font-label)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
          }}
        >
          {cta.label}
        </Link>
      )}
    </div>
  );
}
