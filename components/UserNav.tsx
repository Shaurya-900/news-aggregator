"use client";

import Link from "next/link";
import { SignInButton, UserButton, useUser } from "@clerk/nextjs";
import { Bookmark, PenLine, Newspaper } from "lucide-react";

/**
 * Compact auth + navigation cluster for the header meta bar:
 *   • Blog / Submit links (always visible)
 *   • a "Saved" link + an "Admin" link (admins only) once signed in
 *   • Clerk's <UserButton/> when signed in, a "Sign in" button when not.
 *
 * This is a client component, so gating uses the useUser() hook (not the
 * server-only <Show/> component). publicMetadata.role is readable here, so the
 * admin link is hidden from everyone else — but /admin still re-checks the role
 * server-side, which is the real security boundary.
 */
const linkStyle: React.CSSProperties = {
  fontFamily: "var(--font-label)",
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "var(--ink-60)",
  display: "inline-flex",
  alignItems: "center",
  gap: "4px",
};

export function UserNav() {
  const { isLoaded, isSignedIn, user } = useUser();
  const isAdmin = (user?.publicMetadata?.role as string | undefined) === "admin";

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
      <Link href="/blog" style={linkStyle} className="hover:text-[#376ff4] transition-colors">
        <Newspaper style={{ width: 13, height: 13 }} />
        <span className="hidden md:inline">Blog</span>
      </Link>
      <Link href="/submit" style={linkStyle} className="hover:text-[#376ff4] transition-colors">
        <PenLine style={{ width: 13, height: 13 }} />
        <span className="hidden md:inline">Submit</span>
      </Link>

      {/* Auth-dependent controls render only after Clerk resolves, to avoid a
          "Sign in" → avatar flash on load. */}
      {isLoaded &&
        (isSignedIn ? (
          <>
            <Link href="/saved" style={linkStyle} className="hover:text-[#376ff4] transition-colors">
              <Bookmark style={{ width: 13, height: 13 }} />
              <span className="hidden md:inline">Saved</span>
            </Link>
            {isAdmin && (
              <Link href="/admin" style={linkStyle} className="hover:text-[#376ff4] transition-colors">
                <span>Admin</span>
              </Link>
            )}
            <UserButton />
          </>
        ) : (
          <SignInButton mode="modal">
            {/* Given a real button treatment rather than `linkStyle`. It used
                to be pixel-identical to the Blog and Submit links — same size,
                same 60%-opacity ink — so the one action on the page that we
                actually want a reader to take read as tertiary chrome. */}
            <button
              type="button"
              style={{
                ...linkStyle,
                color: "#fff",
                background: "#376ff4",
                border: "1px solid #376ff4",
                padding: "0.32rem 0.8rem",
              }}
              className="hover:brightness-110 transition-all cursor-pointer"
            >
              Sign in
            </button>
          </SignInButton>
        ))}
    </div>
  );
}
