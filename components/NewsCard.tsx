"use client";

import { motion } from "framer-motion";
import type { Article } from "@/lib/types";

interface NewsCardProps {
  article: Article;
  index: number;
  featured?: boolean;
  /** Top Stories articles get a newspaper-style drop cap on the summary. */
  dropcap?: boolean;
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
}: NewsCardProps) {
  const headlineClass = featured
    ? "text-2xl sm:text-3xl leading-[1.1] text-black group-hover:text-[#0f1b3d] line-clamp-3"
    : "text-base font-bold leading-snug text-black group-hover:text-[#0f1b3d] line-clamp-2";

  const summaryBase = featured
    ? "text-sm leading-relaxed"
    : "text-xs leading-relaxed";
  // Drop-capped summaries render as a plain block (no line-clamp) so the
  // floated first letter can wrap text around it.
  const summaryClass = dropcap
    ? summaryBase
    : `${summaryBase} ${featured ? "line-clamp-3" : "line-clamp-2"}`;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{
        opacity: 1,
        y: 0,
        transition: { delay: index * 0.045, duration: 0.35, ease: "easeOut" },
      }}
      exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
      style={{
        borderBottom: "1px solid rgba(15,27,61,0.12)",
        padding: "0.8rem",
        paddingBottom: "1.2rem",
        marginBottom: "1.2rem",
        transition:
          "transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.4s cubic-bezier(0.22, 1, 0.36, 1)",
        willChange: "transform",
      }}
      className="group hover:-translate-y-[2px] hover:shadow-[0_10px_28px_rgba(15,27,61,0.12)] cursor-pointer"
    >
      <a
        href={article.url}
        target="_blank"
        rel="noopener noreferrer"
        // px-4 on mobile gives the text breathing room from the screen edge;
        // sm:px-0 removes it on desktop, where the column layout already spaces
        // things out. The image cancels this padding (below) to stay full-bleed.
        className="px-4 sm:px-0"
        style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}
      >
        {article.image && (
          <div
            className="-mx-4 sm:mx-0 group-hover:shadow-[0_12px_24px_rgba(15,27,61,0.22)] group-hover:-translate-y-1"
            style={{
              aspectRatio: "16/9",
              overflow: "hidden",
              borderRadius: "2px",
              backgroundColor: "#dbe2f0",
            }}
          >
            <img
              src={article.image}
              alt={article.title}
              loading="lazy"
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
          style={{ display: "flex", alignItems: "center", gap: "6px" }}
          className="text-[10px] tracking-[0.15em] uppercase"
        >
          <span
            style={{
              fontFamily: "'Newsreader', Georgia, serif",
              color: "rgba(15, 27, 61, 0.6)",
              fontWeight: 700,
            }}
          >
            {article.source}
          </span>
          <span style={{ color: "rgba(15, 27, 61, 0.4)" }}>·</span>
          <time
            dateTime={article.published_date}
            style={{
              fontFamily: "'Newsreader', Georgia, serif",
              color: "rgba(15, 27, 61, 0.6)",
            }}
          >
            {formatDate(article.published_date)}
          </time>
          <span style={{ color: "rgba(15, 27, 61, 0.4)" }}>·</span>
          <span
            style={{
              fontFamily: "'Newsreader', Georgia, serif",
              color: "#376ff4",
              border: "1px solid #376ff4",
              padding: "1px 6px",
              display: "inline-block",
              transition:
                "color 0.2s ease-out, border-color 0.2s ease-out, background-color 0.2s ease-out",
            }}
            className="hover:bg-[rgba(55,111,244,0.08)] hover:text-[#2f62e0] hover:border-[#2f62e0] cursor-pointer"
          >
            {article.category}
          </span>
        </div>

        <h3
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            margin: 0,
            fontWeight: featured ? 800 : 700,
            letterSpacing: featured ? "-0.01em" : "normal",
            transition: "color 0.25s ease, text-decoration-color 0.25s ease",
          }}
          className={`${headlineClass} underline decoration-transparent decoration-[1.5px] underline-offset-[3px] group-hover:decoration-[#0f1b3d]`}
        >
          {article.title}
        </h3>

        <p
          style={{ color: "rgba(15, 27, 61, 0.8)", margin: 0 }}
          className={summaryClass}
        >
          {dropcap && article.summary ? (
            <>
              <span
                aria-hidden="true"
                style={{
                  // Floated 2-line drop cap. Box height (font-size × line-height)
                  // ≈ 2 body lines so exactly two lines wrap beside it; margin-top
                  // nudges the cap-top onto the first line and baseline onto line 2.
                  float: "left",
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontWeight: 800,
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
            fontFamily: "'Newsreader', Georgia, serif",
            color: "rgba(15, 27, 61, 0.7)",
            fontWeight: "bold",
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
          className="text-[10px] uppercase tracking-widest group-hover:text-[#0f1b3d] read-story-link-light"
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