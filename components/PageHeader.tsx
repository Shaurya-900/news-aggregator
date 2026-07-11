"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { UserNav } from "./UserNav";

/**
 * Editorial section-front masthead reused by the secondary pages (/saved, /blog,
 * /submit, /admin, /story). Matches the Gazette look: Old-English brand mark,
 * hairline rules, an uppercase kicker + "back to feed" affordance, and a large
 * Fraunces serif title. The home page keeps its richer animated GlassHeader.
 */
export function PageHeader({
  title,
  subtitle,
  kicker = "Back to Feed",
}: {
  title: string;
  subtitle?: string;
  /** Small uppercase back-affordance label above the title. */
  kicker?: string;
}) {
  return (
    <header
      style={{ backgroundColor: "var(--paper)", position: "sticky", top: 0, zIndex: 50 }}
    >
      <div style={{ borderTop: "3px solid var(--rule-double)" }} />
      <div style={{ borderTop: "1px solid var(--rule-soft)" }} />

      {/* Top bar: brand + nav. Wraps cleanly on mobile. */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem",
          flexWrap: "wrap",
          padding: "0.6rem 1.25rem",
        }}
      >
        <Link
          href="/"
          className="gazette-logo-text"
          style={{
            fontFamily:
              "'Engravers Old English', 'Old English Text MT', var(--font-old-english), serif",
            fontSize: "clamp(1.25rem, 4.5vw, 1.7rem)",
            lineHeight: 1,
            color: "var(--ink)",
            fontWeight: 700,
            textDecoration: "none",
            whiteSpace: "nowrap",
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

      {/* Title block */}
      <div style={{ padding: "1.15rem 1.25rem 1.25rem" }}>
        <Link
          href="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "5px",
            fontFamily: "var(--font-label)",
            fontSize: "10.5px",
            fontWeight: 600,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "var(--ink-60)",
            marginBottom: "0.5rem",
          }}
          className="hover:text-[#376ff4] transition-colors"
        >
          <ArrowLeft style={{ width: 12, height: 12 }} />
          {kicker}
        </Link>
        <h1
          style={{
            fontFamily: "var(--font-headline)",
            fontSize: "clamp(1.7rem, 5vw, 2.5rem)",
            fontWeight: 600,
            letterSpacing: "-0.015em",
            lineHeight: 1.1,
            color: "var(--headline)",
            margin: 0,
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "14px",
              lineHeight: 1.5,
              color: "var(--ink-60)",
              maxWidth: "60ch",
              margin: "0.5rem 0 0",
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
