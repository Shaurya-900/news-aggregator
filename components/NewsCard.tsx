"use client";

import { motion } from "framer-motion";
import type { Article } from "@/lib/types";
import { BookmarkButton } from "./BookmarkButton";

interface NewsCardProps {
  article: Article;
  index: number;
  featured?: boolean;
  /** Top Stories articles get a newspaper-style drop cap on the summary. */
  dropcap?: boolean;
  /** E-Cell Highlight styling: accent border + ribbon. */
  highlight?: boolean;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function NewsCard({
  article,
  index,
  featured = false,
  dropcap = false,
  highlight = false,
}: NewsCardProps) {
  const headlineClass = featured
    ? "text-2xl sm:text-3xl leading-[1.1] text-[color:var(--headline)] group-hover:text-[color:var(--ink)] line-clamp-3"
    : "text-base font-bold leading-snug text-[color:var(--headline)] group-hover:text-[color:var(--ink)] line-clamp-2";

  const summaryBase = featured
    ? "text-sm leading-relaxed"
    : "text-xs leading-relaxed";
  // Internal (user-written) stories have a relative /story/... url — open those
  // in the same tab and without the external-link rel. External news opens in a
  // new tab as before.
  const isInternal = article.url.startsWith("/");

  // Only drop-cap summaries that open with a letter/digit — a giant floated
  // quotation mark or dash reads as a rendering glitch, not typography.
  const showDropcap = dropcap && /^[A-Za-z0-9]/.test(article.summary ?? "");
  // Drop-capped summaries render as a plain block (no line-clamp) so the
  // floated first letter can wrap text around it.
  const summaryClass = showDropcap
    ? summaryBase
    : `${summaryBase} ${featured ? "line-clamp-3" : "line-clamp-2"}`;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{
        opacity: 1,
        y: 0,
        transition: { delay: index * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] },
      }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.25, ease: "easeIn" } }}
      style={{
        position: "relative",
        borderBottom: "1px solid var(--rule)",
        padding: "0.8rem",
        paddingBottom: "1.2rem",
        marginBottom: "1.2rem",
        transition:
          "transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.4s cubic-bezier(0.22, 1, 0.36, 1)",
        willChange: "transform",
        // E-Cell Highlight: accent frame so it reads as featured, not a normal
        // card. Extra top padding clears the absolutely-positioned ribbon.
        ...(highlight && {
          border: "1px solid #376ff4",
          borderLeft: "3px solid #376ff4",
          background: "rgba(55,111,244,0.04)",
          paddingTop: "2.1rem",
        }),
      }}
      className="group hover:-translate-y-[2px] hover:shadow-[0_10px_28px_rgba(22,46,147,0.35)] cursor-pointer"
    >
      {highlight && (
        <span
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            zIndex: 5,
            background: "#376ff4",
            color: "#fff",
            fontFamily: "var(--font-label)",
            fontSize: "10px",
            fontWeight: 700,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            padding: "3px 8px",
          }}
        >
          ★ E-Cell Highlight
        </span>
      )}

      {/* Bookmark overlay — sits above the link so a click saves, not navigates. */}
      <div style={{ position: "absolute", top: "0.6rem", right: "0.6rem", zIndex: 5 }}>
        <BookmarkButton articleId={article.id} />
      </div>

      <a
        href={article.url}
        target={isInternal ? undefined : "_blank"}
        rel={isInternal ? undefined : "noopener noreferrer"}
        // px-4 on mobile gives the text breathing room from the screen edge;
        // sm:px-0 removes it on desktop, where the column layout already spaces
        // things out. The image cancels this padding (below) to stay full-bleed.
        className="px-4 sm:px-0"
        style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}
      >
        {article.image && (
          <div
            className="-mx-4 sm:mx-0 group-hover:shadow-[0_12px_24px_rgba(22,46,147,0.38)] group-hover:-translate-y-1"
            style={{
              aspectRatio: "16/9",
              overflow: "hidden",
              borderRadius: "0px",
              backgroundColor: "var(--card-bg)",
              transition:
                "transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.4s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <img
              src={article.image}
              alt={article.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center",
                transition: "transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className="group-hover:scale-[1.04]"
            />
          </div>
        )}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            rowGap: "4px",
            gap: "6px",
            fontFamily: "var(--font-label)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.12em",
            // Imageless cards (highlights with no picture) put this row directly
            // under the absolutely-positioned bookmark button; reserve space on
            // the right so the category pill can't render underneath it.
            paddingRight: article.image ? undefined : "2.25rem",
          }}
          className="uppercase"
        >
          <span
            style={{
              color: "var(--ink-60)",
            }}
          >
            {article.source}
          </span>
          <span style={{ color: "var(--ink-40)" }}>·</span>
          <time
            dateTime={article.published_date}
            style={{ color: "var(--ink-60)" }}
          >
            {formatDate(article.published_date)}
          </time>
          <span style={{ color: "var(--ink-40)" }}>·</span>
          {article.categories?.map((cat) => (
            <span
              key={cat}
              style={{
                fontFamily: "var(--font-label)",
                color: "var(--color-brand)",
                border: "1px solid var(--color-brand)",
                padding: "1px 6px",
                display: "inline-block",
                marginRight: "4px",
                transition:
                  "color 0.2s ease-out, border-color 0.2s ease-out, background-color 0.2s ease-out",
              }}
              className="hover:bg-[rgba(55,111,244,0.08)] hover:text-[var(--color-brand-dark)] hover:border-[var(--color-brand-dark)] cursor-pointer"
            >
              {cat}
            </span>
          ))}
        </div>

        <h3
          style={{
            fontFamily: "var(--font-headline)",
            margin: 0,
            fontWeight: 600,
            letterSpacing: featured ? "-0.01em" : "normal",
            transition: "color 0.25s ease, text-decoration-color 0.25s ease",
          }}
          className={`${headlineClass} underline decoration-transparent decoration-[1.5px] underline-offset-[3px] group-hover:decoration-[color:var(--ink)]`}
        >
          {article.title}
        </h3>

        <p
          style={{
            fontFamily: "var(--font-body)",
            fontWeight: 400,
            color: "var(--ink-80)",
            margin: 0,
          }}
          className={summaryClass}
        >
          {showDropcap && article.summary ? (
            <>
              <span
                aria-hidden="true"
                style={{
                  // Floated 2-line drop cap. Box height (font-size × line-height)
                  // ≈ 2 body lines so exactly two lines wrap beside it; margin-top
                  // nudges the cap-top onto the first line and baseline onto line 2.
                  float: "left",
                  fontFamily: "var(--font-headline)",
                  fontWeight: 600,
                  fontSize: "3.35em",
                  lineHeight: 0.97,
                  marginTop: "-0.04em",
                  marginRight: "0.1em",
                  color: "#376ff4",
                }}
              >
                {article.summary.charAt(0)}
              </span>
              {article.summary.slice(1)}
            </>
          ) : (
            article.summary
          )}
        </p>

        <span
          style={{
            fontFamily: "var(--font-label)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.12em",
            color: "var(--ink-70)",
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
          className="uppercase read-story-link-light"
        >
          Read full story
          <span
            style={{ display: "inline-block", transition: "transform 0.25s" }}
            className="group-hover:translate-x-1"
          >
            →
          </span>
        </span>
      </a>
    </motion.article>
  );
}