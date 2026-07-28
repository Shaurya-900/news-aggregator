"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { motion } from "framer-motion";
import { ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import type { LinkedInEmbedPost } from "@/lib/linkedin-embed";

/**
 * One LinkedIn post, rendered as first-party DOM.
 *
 * Shared by the sidebar ("Latest from E-Cell") and the full feed modal, so both
 * surfaces stay visually identical and there's one place to fix a layout bug.
 * The post data comes from lib/linkedin-embed.ts — no iframe, no Elfsight, no
 * third-party script.
 */

export const META_TEXT: React.CSSProperties = {
  fontFamily: "var(--font-label)",
  fontSize: "10px",
  letterSpacing: "0.06em",
  color: "var(--ink-60)",
};

interface LinkedInPostCardProps {
  post: LinkedInEmbedPost;
  /** Lines of body text shown before "Read more". */
  collapsedLines?: number;
  /** Cap on the media image height — the modal has more room than the sidebar. */
  maxImageHeight?: number;
}

// useLayoutEffect warns during SSR; the measurement only matters in the browser.
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function LinkedInPostCard({
  post,
  collapsedLines = 6,
  maxImageHeight = 260,
}: LinkedInPostCardProps) {
  const bodyId = useId();
  const [isExpanded, setIsExpanded] = useState(false);

  const textRef = useRef<HTMLParagraphElement>(null);
  const [fullHeight, setFullHeight] = useState(0);
  const [collapsedHeight, setCollapsedHeight] = useState(0);
  const [measured, setMeasured] = useState(false);

  // Measure the real rendered text rather than guessing at pixels. The widget
  // this replaced cropped at a hardcoded 350px tuned to one specific post;
  // line-height x lines works for every post at every column width.
  const measure = useCallback(() => {
    const el = textRef.current;
    if (!el) return;
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 20;
    setFullHeight(el.scrollHeight);
    setCollapsedHeight(lineHeight * collapsedLines);
    setMeasured(true);
  }, [collapsedLines]);

  useIsomorphicLayoutEffect(() => {
    measure();
    const el = textRef.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure, post.text]);

  const overflows = measured && fullHeight > collapsedHeight + 4;
  const targetHeight = isExpanded
    ? fullHeight
    : Math.min(fullHeight, collapsedHeight);

  return (
    <article
      style={{
        backgroundColor: "var(--paper)",
        border: "1px solid var(--rule-soft)",
        padding: "0.9rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
      }}
    >
      <header style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        {post.author.avatarUrl && (
          <img
            src={post.author.avatarUrl}
            alt=""
            width={32}
            height={32}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            style={{ width: 32, height: 32, objectFit: "cover", borderRadius: "50%", flexShrink: 0 }}
          />
        )}
        <div style={{ minWidth: 0 }}>
          <a
            href={post.author.profileUrl ?? post.permalink}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontFamily: "var(--font-headline)",
              fontSize: "12px",
              fontWeight: 600,
              color: "var(--ink)",
              display: "block",
              lineHeight: 1.25,
              // The account name is arbitrary text in a card that renders as
              // narrow as ~137px in the feed sidebar. "Entrepreneurship" alone
              // measures 106px, and with the default `overflow-wrap: normal` an
              // unbreakable word just paints straight past the card border
              // rather than wrapping — the box stayed inside, only the ink
              // escaped, which is why it doesn't show up as element overflow.
              overflowWrap: "anywhere",
            }}
          >
            {post.author.name ?? "E-Cell"}
          </a>
          <span style={{ ...META_TEXT, display: "block", marginTop: 2 }}>
            {post.relativeTime ? `${post.relativeTime} ago` : "On LinkedIn"}
          </span>
        </div>
      </header>

      {/* Height animates against measured content, not a fixed crop */}
      <motion.div
        style={{ position: "relative", overflow: "hidden" }}
        initial={false}
        animate={{ height: measured ? targetHeight : "auto" }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        <p
          ref={textRef}
          id={bodyId}
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "13px",
            lineHeight: 1.55,
            color: "var(--ink-80)",
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            margin: 0,
          }}
        >
          {post.text}
        </p>

        {overflows && !isExpanded && (
          <div
            style={{
              position: "absolute",
              insetInline: 0,
              bottom: 0,
              height: 36,
              background: "linear-gradient(to bottom, transparent, var(--paper))",
              pointerEvents: "none",
            }}
          />
        )}
      </motion.div>

      {overflows && (
        <button
          onClick={() => setIsExpanded((v) => !v)}
          aria-expanded={isExpanded}
          aria-controls={bodyId}
          className="group transition-colors"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            fontFamily: "var(--font-label)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "#376ff4",
            background: "none",
            border: "none",
            padding: 0,
            cursor: "pointer",
            alignSelf: "flex-start",
          }}
        >
          {isExpanded ? "Show less" : "Read more"}
          {isExpanded ? (
            <ChevronUp className="w-3.5 h-3.5 transition-transform duration-300 group-hover:-translate-y-[2px]" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-y-[2px]" />
          )}
        </button>
      )}

      {post.imageUrl && (
        <a
          href={post.permalink}
          target="_blank"
          rel="noopener noreferrer"
          style={{ display: "block" }}
        >
          <img
            src={post.imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            style={{
              width: "100%",
              height: "auto",
              maxHeight: maxImageHeight,
              objectFit: "cover",
              display: "block",
              border: "1px solid var(--rule-soft)",
            }}
          />
        </a>
      )}

      {/* flexWrap matters here: this card also renders in the feed's sidebar,
          which is 24% of the viewport — about 158px at a 660px window. At that
          width the row couldn't fit on one line, and because a flex item won't
          shrink below its min-content width the link and its icon spilled out
          past the card's right border instead of wrapping. */}
      <footer
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "0.35rem 0.5rem",
          borderTop: "1px solid var(--rule-soft)",
          paddingTop: "0.6rem",
        }}
      >
        <span style={{ ...META_TEXT, minWidth: 0 }}>
          {post.reactions !== null
            ? `${post.reactions} reaction${post.reactions === 1 ? "" : "s"}`
            : ""}
        </span>
        <a
          href={post.permalink}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            ...META_TEXT,
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            minWidth: 0,
            fontWeight: 600,
            textTransform: "uppercase",
            color: "#376ff4",
          }}
        >
          <span style={{ minWidth: 0 }}>View on LinkedIn</span>
          <ExternalLink style={{ width: 11, height: 11, flexShrink: 0 }} />
        </a>
      </footer>
    </article>
  );
}

/** Loading placeholder matching the card's shape. */
export function LinkedInPostSkeleton() {
  return (
    <div
      className="animate-pulse"
      style={{
        backgroundColor: "var(--paper)",
        border: "1px solid var(--rule-soft)",
        padding: "0.9rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
      }}
      aria-hidden="true"
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <div
          style={{ width: 32, height: 32, backgroundColor: "var(--ink-40)", opacity: 0.2 }}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div
            style={{ width: 110, height: 9, backgroundColor: "var(--ink-40)", opacity: 0.2 }}
          />
          <div
            style={{ width: 70, height: 8, backgroundColor: "var(--ink-40)", opacity: 0.2 }}
          />
        </div>
      </div>
      {[100, 95, 88].map((w) => (
        <div
          key={w}
          style={{
            width: `${w}%`,
            height: 8,
            backgroundColor: "var(--ink-40)",
            opacity: 0.2,
          }}
        />
      ))}
      <div
        style={{ width: "100%", height: 120, backgroundColor: "var(--ink-40)", opacity: 0.2 }}
      />
    </div>
  );
}
