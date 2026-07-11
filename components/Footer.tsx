import Link from "next/link";

/**
 * Editorial colophon footer for the Gazette. Square, rule-lined, and typeset in
 * the same tokens as the masthead. Rendered at the bottom of the home feed and
 * the secondary section pages.
 */

const labelStyle: React.CSSProperties = {
  fontFamily: "var(--font-label)",
  fontSize: "10.5px",
  fontWeight: 600,
  letterSpacing: "0.14em",
  textTransform: "uppercase",
  color: "var(--ink-50)",
  marginBottom: "0.75rem",
};

const linkStyle: React.CSSProperties = {
  fontFamily: "var(--font-body)",
  fontSize: "14px",
  color: "var(--ink-80)",
  lineHeight: 1.9,
  display: "block",
  width: "fit-content",
};

const FOOTER_LINKS: { href: string; label: string }[] = [
  { href: "/", label: "The Feed" },
  { href: "/blog", label: "Blog" },
  { href: "/submit", label: "Submit a Story" },
  { href: "/saved", label: "Saved" },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer style={{ backgroundColor: "var(--paper)", marginTop: "1rem" }}>
      {/* Double top rule, echoing the masthead. */}
      <div style={{ borderTop: "2px solid var(--rule-double)" }} />
      <div style={{ borderTop: "1px solid var(--rule)" }} />

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "2.25rem 1.5rem 1.5rem" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: "2rem",
          }}
        >
          {/* Colophon */}
          <div style={{ flex: "1 1 300px", minWidth: 0 }}>
            <Link
              href="/"
              className="gazette-logo-text"
              style={{
                fontFamily:
                  "'Engravers Old English', 'Old English Text MT', var(--font-old-english), serif",
                fontSize: "1.9rem",
                lineHeight: 1,
                color: "var(--ink)",
                fontWeight: 700,
                textDecoration: "none",
                whiteSpace: "nowrap",
              }}
            >
              E-Cell Gazette
            </Link>
            <p
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "14px",
                lineHeight: 1.6,
                color: "var(--ink-60)",
                maxWidth: "42ch",
                margin: "0.85rem 0 0",
              }}
            >
              Startup news, funding rounds, and ecosystem updates — curated by the
              Entrepreneurship Cell, Shiv Nadar University.
            </p>
          </div>

          {/* Navigation */}
          <nav aria-label="Footer" style={{ flex: "0 1 auto" }}>
            <div style={labelStyle}>The Paper</div>
            {FOOTER_LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                style={linkStyle}
                className="hover:text-[#376ff4] transition-colors"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Bottom bar */}
        <div
          style={{
            marginTop: "2rem",
            paddingTop: "1rem",
            borderTop: "1px solid var(--rule-soft)",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: "0.5rem 1.5rem",
            fontFamily: "var(--font-label)",
            fontSize: "10.5px",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "var(--ink-50)",
          }}
        >
          <span suppressHydrationWarning>
            © {year} E-Cell · Shiv Nadar University
          </span>
          <span>Published from the wire room</span>
        </div>
      </div>
    </footer>
  );
}
