"use client";

import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import {
  LinkedInPostCard,
  LinkedInPostSkeleton,
  META_TEXT,
} from "./LinkedInPostCard";
import { ECELL_LINKEDIN_URLS } from "@/lib/linkedin";
import type { LinkedInEmbedPost } from "@/lib/linkedin-embed";

/**
 * "Latest from E-Cell" — the newest post from the curated LinkedIn feed.
 *
 * Replaced an <iframe> of LinkedIn's embed page that was pinned to one
 * hardcoded post and cropped at a magic 350px. It now reads the same curated
 * feed the modal uses (`/api/linkedin-feed`, admin-managed), so publishing a
 * new post to the sidebar is a paste in the Editor's Desk, not a code change.
 */

const SECTION_LABEL: React.CSSProperties = {
  fontFamily: "var(--font-label)",
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--ink)",
  marginBottom: "0.85rem",
  paddingBottom: "0.5rem",
  borderBottom: "1px solid var(--rule-strong)",
  display: "block",
};

export function LatestLinkedInPost() {
  const [post, setPost] = useState<LinkedInEmbedPost | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const res = await fetch("/api/linkedin-feed", {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const data = await res.json();
        const first = data.posts?.[0] as LinkedInEmbedPost | undefined;
        if (first) setPost(first);
        else setFailed(true);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load LinkedIn post:", error);
          setFailed(true);
        }
      }
    }

    load();
    return () => controller.abort();
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
      <span style={SECTION_LABEL} className="px-4 sm:px-0">
        Latest from E-Cell
      </span>

      {!post && !failed && <LinkedInPostSkeleton />}

      {failed && (
        <a
          href={ECELL_LINKEDIN_URLS[0]}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            ...META_TEXT,
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "0.9rem",
            backgroundColor: "var(--paper)",
            border: "1px solid var(--rule-soft)",
            textTransform: "uppercase",
            fontWeight: 600,
          }}
        >
          Posts unavailable — view on LinkedIn
          <ExternalLink style={{ width: 12, height: 12 }} />
        </a>
      )}

      {post && <LinkedInPostCard post={post} />}
    </div>
  );
}
