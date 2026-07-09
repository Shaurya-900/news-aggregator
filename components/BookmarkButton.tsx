"use client";

import { Bookmark } from "lucide-react";
import { SignInButton } from "@clerk/nextjs";
import { useSaved } from "./SavedProvider";

/**
 * The save/bookmark toggle shown on every article card.
 *
 * Signed in  → clicking toggles the bookmark (optimistically, via SavedProvider).
 * Signed out → clicking opens Clerk's sign-in modal instead, so anonymous
 *              visitors are nudged to log in rather than hitting a dead button.
 *
 * Rendered as a sibling of the card's <a> (never nested inside it) so a click
 * bookmarks without also opening the article link. Note: globals.css forces
 * `border-radius: 0` everywhere, so this is intentionally a crisp square control
 * (an editorial chip), not a pill — with a frosted backdrop so it stays legible
 * over both paper and full-bleed images.
 */
export function BookmarkButton({ articleId }: { articleId: string }) {
  const { savedIds, isSignedIn, toggle } = useSaved();
  const saved = savedIds.has(articleId);

  const baseStyle: React.CSSProperties = {
    display: "grid",
    placeItems: "center",
    width: "32px",
    height: "32px",
    border: `1px solid ${saved ? "#376ff4" : "var(--rule)"}`,
    background: saved ? "#376ff4" : "color-mix(in srgb, var(--paper) 80%, transparent)",
    color: saved ? "#ffffff" : "var(--ink-70)",
    backdropFilter: "blur(6px)",
    WebkitBackdropFilter: "blur(6px)",
    boxShadow: saved
      ? "0 2px 8px rgba(55,111,244,0.35)"
      : "0 1px 4px rgba(15,27,61,0.14)",
    cursor: "pointer",
    transition:
      "background 0.18s ease, border-color 0.18s ease, color 0.18s ease, transform 0.12s ease",
  };

  const icon = (
    <Bookmark
      style={{ width: 15, height: 15 }}
      strokeWidth={2.25}
      color={saved ? "#ffffff" : "currentColor"}
      fill={saved ? "#ffffff" : "none"}
    />
  );

  // Tailwind: press-pop + cobalt hover accent when not saved.
  const cls = saved
    ? "active:scale-90"
    : "active:scale-90 hover:text-[#376ff4] hover:border-[#376ff4]";

  if (!isSignedIn) {
    return (
      <SignInButton mode="modal">
        <button
          type="button"
          aria-label="Sign in to save this story"
          onClick={(e) => e.stopPropagation()}
          style={baseStyle}
          className={cls}
        >
          {icon}
        </button>
      </SignInButton>
    );
  }

  return (
    <button
      type="button"
      aria-label={saved ? "Remove from saved" : "Save for later"}
      aria-pressed={saved}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void toggle(articleId);
      }}
      style={baseStyle}
      className={cls}
    >
      {icon}
    </button>
  );
}
