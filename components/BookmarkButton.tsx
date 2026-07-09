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
 * bookmarks without also opening the article link.
 */
export function BookmarkButton({ articleId }: { articleId: string }) {
  const { savedIds, isSignedIn, toggle } = useSaved();
  const saved = savedIds.has(articleId);

  const icon = (
    <Bookmark
      style={{ width: 16, height: 16 }}
      strokeWidth={2}
      color={saved ? "#376ff4" : "currentColor"}
      fill={saved ? "#376ff4" : "none"}
    />
  );

  const baseStyle: React.CSSProperties = {
    display: "grid",
    placeItems: "center",
    width: "30px",
    height: "30px",
    borderRadius: "9999px",
    border: "1px solid var(--rule)",
    background: "var(--paper)",
    color: "var(--ink-60)",
    cursor: "pointer",
    boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
  };

  if (!isSignedIn) {
    // The modal opens on click; we still stop the event from bubbling to the card.
    return (
      <SignInButton mode="modal">
        <button
          type="button"
          aria-label="Sign in to save this story"
          onClick={(e) => e.stopPropagation()}
          style={baseStyle}
          className="transition-colors hover:text-[#376ff4] hover:border-[#376ff4]"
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
      className="transition-colors hover:text-[#376ff4] hover:border-[#376ff4]"
    >
      {icon}
    </button>
  );
}
