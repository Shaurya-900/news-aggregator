"use client";

import { motion } from "framer-motion";
import type { Article } from "@/lib/types";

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
        transition: { delay: index * 0.04, duration: 0.28, ease: "easeOut" },
      }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.18 } }}
      style={{
        borderBottom: "1px solid rgba(15, 27, 61, 0.12)",
        paddingTop: "0.1rem",
        paddingBottom: "1.1rem",
        marginBottom: "0.9rem",
      }}
      className="group last:border-b-0 px-3 py-2 -mx-3 rounded-[3px] transition-colors duration-300 ease-out hover:bg-[rgba(15,27,61,0.04)] cursor-pointer"
    >
      <a
        href={article.url}
        target="_blank"
        rel="noopener noreferrer"
        style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}
      >
        {/* Source + date */}
        <div
          style={{ display: "flex", alignItems: "center", gap: 5 }}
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
            style={{ fontFamily: "'Newsreader', Georgia, serif", color: "rgba(15, 27, 61, 0.6)" }}
          >
            {formatDate(article.published_date)}
          </time>
        </div>

        {/* Headline */}
        <h3
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            color: "#0f1b3d",
            margin: 0,
            fontWeight: 600,
            lineHeight: "1.38",
            transition: "color 0.2s, text-decoration-color 0.2s",
          }}
          className="text-[14.5px] underline decoration-transparent decoration-[1.5px] underline-offset-[3px] group-hover:text-[#0f1b3d] group-hover:decoration-[#0f1b3d] line-clamp-3"
        >
          {article.title}
        </h3>

        {/* Summary */}
        {article.summary && (
          <p
            style={{ color: "rgba(15, 27, 61, 0.8)", margin: 0 }}
            className="text-xs leading-relaxed line-clamp-2"
          >
            {article.summary}
          </p>
        )}

        {/* Category pill */}
        <span
          style={{
            fontFamily: "'Newsreader', Georgia, serif",
            color: "#376ff4",
            border: "1px solid #376ff4",
            padding: "1px 6px",
            display: "inline-block",
            marginTop: "2px",
            width: "fit-content",
            transition: "color 0.2s ease-out, border-color 0.2s ease-out, background-color 0.2s ease-out",
          }}
          className="text-[9.5px] tracking-[0.14em] uppercase hover:bg-[rgba(55,111,244,0.08)] hover:text-[#2f62e0] hover:border-[#2f62e0] cursor-pointer"
        >
          {article.category}
        </span>
      </a>
    </motion.article>
  );
}