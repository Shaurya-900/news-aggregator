"use client";

import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";
import { UserNav } from "./UserNav";

/**
 * Lightweight masthead reused by the secondary pages (/saved, /blog, /submit,
 * /admin). The home page keeps its own richer GlassHeader; this just gives the
 * other pages the brand, navigation, and a way back to the feed.
 */
export function PageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header
      style={{ backgroundColor: "var(--paper)", position: "sticky", top: 0, zIndex: 50 }}
    >
      <div style={{ borderTop: "3px solid var(--rule-double)" }} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          padding: "0.7rem 1.5rem",
        }}
      >
        <Link
          href="/"
          style={{
            fontFamily:
              "'Engravers Old English', 'Old English Text MT', var(--font-old-english), serif",
            fontSize: "clamp(1.5rem, 3vw, 2rem)",
            lineHeight: 1,
            color: "var(--ink)",
            fontWeight: 700,
            textDecoration: "none",
          }}
        >
          E-Cell Gazette
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <UserNav />
          <ThemeToggle />
        </div>
      </div>
      <div style={{ borderTop: "1px solid var(--rule)" }} />
      <div style={{ padding: "1.1rem 1.5rem" }}>
        <h1
          style={{
            fontFamily: "var(--font-headline)",
            fontSize: "clamp(1.4rem, 3vw, 1.9rem)",
            fontWeight: 600,
            color: "var(--ink)",
            margin: 0,
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "13px",
              color: "var(--ink-60)",
              margin: "0.3rem 0 0",
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
      <div style={{ borderTop: "2px solid var(--rule-double)" }} />
    </header>
  );
}
