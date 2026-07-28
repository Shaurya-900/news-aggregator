// No "use client" directive: this is only imported by HomeFeed, which is
// already a client component, so it's part of the client bundle either way.
// Declaring it as its own client entry point would make Next treat
// `onPersonalise` as a cross-boundary prop and demand it be serializable.
import { useEffect, useState } from "react";
import { SignInButton, useAuth } from "@clerk/nextjs";
import Link from "next/link";
import { Bookmark, PenLine, Sparkles, X } from "lucide-react";

/**
 * One-time value proposition for signed-out visitors.
 *
 * The site had three things worth an account — a personalised feed, saved
 * stories, and open submissions — and advertised none of them: "Sign in" and
 * "Submit" sat in the meta bar styled exactly like the "Blog" link, at 11px in
 * 60%-opacity ink. A first-time reader had no way to learn any of it existed.
 *
 * Deliberately a strip and not a modal. An interstitial would convert harder
 * but it would also be the first thing a reader meets on a *news* site, before
 * a single headline — which is how you train people to dismiss things without
 * reading. This sits above the feed, states the three benefits plainly, and
 * goes away for good once dismissed.
 */
const DISMISS_KEY = "gz:welcome-dismissed";

export function WelcomeBanner({ onPersonalise }: { onPersonalise: () => void }) {
  const { isLoaded, isSignedIn } = useAuth();
  // localStorage isn't readable while rendering on the server, so the banner
  // stays unmounted until after hydration rather than risking a mismatch (or a
  // flash of a banner the reader already dismissed).
  const [ready, setReady] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      // Private browsing / storage disabled — show it rather than crash.
      setDismissed(false);
    }
    setReady(true);
  }, []);

  function dismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* nothing to persist to; it'll return next visit, which is acceptable */
    }
  }

  if (!ready || !isLoaded || isSignedIn || dismissed) return null;

  return (
    <aside
      aria-label="What you can do with an account"
      style={{
        position: "relative",
        borderBottom: "1px solid var(--rule-strong)",
        borderTop: "3px solid #376ff4",
        background: "var(--paper-deep)",
        padding: "0.95rem 3rem 0.95rem 1.5rem",
      }}
    >
      <h2
        style={{
          fontFamily: "var(--font-label)",
          fontSize: "11px",
          fontWeight: 600,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: "#376ff4",
          margin: "0 0 0.45rem",
        }}
      >
        The Gazette, your way
      </h2>

      <p
        style={{
          fontFamily: "var(--font-body)",
          fontSize: "14px",
          lineHeight: 1.55,
          color: "var(--ink-80)",
          margin: "0 0 0.8rem",
          maxWidth: "62ch",
        }}
      >
        Create a free account to tune this feed to your topics, save stories for
        later, and publish your own writing.
      </p>

      <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
        <SignInButton mode="modal">
          <button type="button" style={primaryCta}>
            <Bookmark size={13} aria-hidden="true" />
            Sign in — it&apos;s free
          </button>
        </SignInButton>

        {/* This banner only ever renders for signed-out readers, so
            "Personalise my feed" always needed an account. It used to just
            switch tabs and show a *second* sign-in pitch — two clicks to reach
            the same modal. Now it opens sign-in directly and pre-selects the
            For You tab underneath, so the topic picker is already waiting when
            the reader comes back from Clerk. */}
        <SignInButton mode="modal">
          <button type="button" onClick={onPersonalise} style={secondaryCta}>
            <Sparkles size={13} aria-hidden="true" />
            Personalise my feed
          </button>
        </SignInButton>

        <Link href="/submit" style={secondaryCta}>
          <PenLine size={13} aria-hidden="true" />
          Write for the Gazette
        </Link>
      </div>

      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss"
        style={{
          position: "absolute",
          top: "0.9rem",
          right: "0.9rem",
          display: "grid",
          placeItems: "center",
          width: "26px",
          height: "26px",
          background: "none",
          border: "1px solid var(--rule)",
          color: "var(--ink-60)",
          cursor: "pointer",
        }}
        className="hover:text-[#376ff4] hover:border-[#376ff4] transition-colors"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </aside>
  );
}

const ctaBase: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.4rem",
  padding: "0.5rem 1rem",
  fontFamily: "var(--font-label)",
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  cursor: "pointer",
  border: "1px solid transparent",
};

const primaryCta: React.CSSProperties = {
  ...ctaBase,
  background: "#376ff4",
  color: "#fff",
  borderColor: "#376ff4",
};

const secondaryCta: React.CSSProperties = {
  ...ctaBase,
  background: "transparent",
  color: "var(--ink)",
  borderColor: "var(--rule-strong)",
};
