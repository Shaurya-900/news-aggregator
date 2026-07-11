"use client";

import { motion } from "framer-motion";
import type { Article } from "@/lib/types";
import { BookmarkButton } from "./BookmarkButton";

interface TextNewsCardProps {
  article: Article;
  index: number;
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

export function TextNewsCard({ article, index }: TextNewsCardProps) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{
        opacity: 1,
        y: 0,
        transition: { delay: index * 0.04, duration: 0.42, ease: [0.22, 1, 0.36, 1] },
      }}
      exit={{ opacity: 0, y: -5, transition: { duration: 0.22, ease: "easeIn" } }}
      style={{
        position: "relative",
        borderBottom: "1px solid var(--rule)",
        paddingTop: "0.1rem",
        paddingBottom: "1.1rem",
        marginBottom: "0.9rem",
      }}
      className="group last:border-b-0 px-3 py-2 -mx-3 transition-colors duration-300 ease-out hover:bg-[color:var(--hover-wash)] cursor-pointer"
    >
      {/* Bookmark overlay — sibling of the link so a click saves, not navigates. */}
      <div style={{ position: "absolute", top: "0.35rem", right: "0.35rem", zIndex: 5 }}>
        <BookmarkButton articleId={article.id} />
      </div>

      <a
        href={article.url}
        target={article.url.startsWith("/") ? undefined : "_blank"}
        rel={article.url.startsWith("/") ? undefined : "noopener noreferrer"}
        style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}
      >
        {/* Source + date */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            rowGap: "4px",
            gap: 5,
            fontFamily: "var(--font-label)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.12em",
            // Reserve space so a long source name can't render underneath the
            // absolutely-positioned bookmark button in the top-right corner.
            paddingRight: "1.75rem",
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
        </div>

        {/* Headline */}
        <h3
          style={{
            fontFamily: "var(--font-headline)",
            color: "var(--ink)",
            margin: 0,
            fontWeight: 600,
            lineHeight: "1.38",
            transition: "color 0.2s, text-decoration-color 0.2s",
          }}
          className="text-[14.5px] underline decoration-transparent decoration-[1.5px] underline-offset-[3px] group-hover:decoration-[color:var(--ink)] line-clamp-3"
        >
          {article.title}
        </h3>

        {/* Summary */}
        {article.summary && (
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontWeight: 400,
              color: "var(--ink-80)",
              margin: 0,
            }}
            className="text-xs leading-relaxed line-clamp-2"
          >
            {article.summary}
          </p>
        )}

        {/* Category pill */}
        <span
          style={{
            fontFamily: "var(--font-label)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.12em",
            color: "var(--color-brand)",
            border: "1px solid var(--color-brand)",
            padding: "1px 6px",
            display: "inline-block",
            marginTop: "2px",
            width: "fit-content",
            transition: "color 0.2s ease-out, border-color 0.2s ease-out, background-color 0.2s ease-out",
          }}
          className="uppercase hover:bg-[rgba(55,111,244,0.08)] hover:text-[var(--color-brand-dark)] hover:border-[var(--color-brand-dark)] cursor-pointer"
        >
          {article.categories?.join(" / ")}
        </span>
      </a>
    </motion.article>
  );
}