"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowIcon } from "./ArrowIcon";
import { BookmarkButton } from "./BookmarkButton";
import type { Article } from "@/lib/types";

interface FeaturedTextPanelProps {
  articles: Article[];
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

export function FeaturedTextPanel({ articles }: FeaturedTextPanelProps) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Minimum distance to trigger swipe (in px)
  const minSwipeDistance = 50;

  // Slice to exactly 5 articles to prevent mismatch
  const displayArticles = articles.slice(0, 5);

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    const itemsCount = displayArticles.length;
    if (isLeftSwipe) {
      setCurrent((prev) => (prev + 1) % itemsCount);
    } else if (isRightSwipe) {
      setCurrent((prev) => (prev - 1 + itemsCount) % itemsCount);
    }
  };

  useEffect(() => {
    if (displayArticles.length <= 1 || paused) return;
    intervalRef.current = setInterval(() => {
      setCurrent((prev) => (prev + 1) % displayArticles.length);
    }, 5000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [displayArticles.length, paused]);

  // Filtering (search/category) can shrink the list below the stored index —
  // e.g. rotation is on slide 6 and a search leaves 2 articles. Reset so we
  // never read articles[current] === undefined.
  useEffect(() => {
    if (current >= displayArticles.length && displayArticles.length > 0) {
      setCurrent(0);
    }
  }, [displayArticles.length, current]);

  if (displayArticles.length === 0) return null;

  // The effect above resets out-of-range indexes, but effects run after
  // render — fall back to the first article for that in-between frame.
  const article = displayArticles[current] ?? displayArticles[0];

  return (
    <div
      className="relative overflow-hidden flex flex-col transition-shadow duration-300 hover:shadow-[0_12px_30px_rgba(22,46,147,0.45)]"
      style={{
        background: "var(--panel)",
        border: "1px solid var(--panel-border)",
        borderRadius: "0px",
        minHeight: "200px",
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {/* top label bar */}
      <div
        className="flex items-center justify-between px-6 py-3 border-b border-white/20"
        style={{
          fontFamily: "var(--font-label)",
          fontSize: "11px",
          fontWeight: 600,
          letterSpacing: "0.12em",
        }}
      >
        <span className="uppercase text-white/60">
          Editor's Picks
        </span>
        <div className="flex gap-1 items-center">
          {displayArticles.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              style={{
                height: "3px",
                width: i === current ? "24px" : "8px",
                backgroundColor: i === current ? "#376ff4" : "rgba(255, 255, 255, 0.3)",
                transition: "width 0.3s ease, background-color 0.3s ease",
                border: "none",
                cursor: "pointer",
                padding: 0,
              }}
            />
          ))}
        </div>
      </div>

      {/* Bookmark overlay — sibling of the link so a click saves, not navigates. */}
      <div style={{ position: "absolute", top: "3rem", right: "0.75rem", zIndex: 5 }}>
        <BookmarkButton articleId={article.id} />
      </div>

      {/* rotating article */}
      <AnimatePresence mode="wait">
        <motion.a
          key={article.id}
          href={article.url}
          target={article.url.startsWith("/") ? undefined : "_blank"}
          rel={article.url.startsWith("/") ? undefined : "noopener noreferrer"}
          initial={{ opacity: 0, y: 8 }}
          animate={{
            opacity: 1,
            y: 0,
            transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
          }}
          exit={{ opacity: 0, y: -6, transition: { duration: 0.25, ease: "easeIn" } }}
          className="flex flex-col flex-1 px-6 py-4 group"
        >
          <div
            className="text-[11px] uppercase text-white/60 mb-2"
            style={{
              fontFamily: "var(--font-label)",
              fontWeight: 600,
              letterSpacing: "0.12em",
              paddingRight: "2.25rem",
            }}
          >
            {article.source} · {formatDate(article.published_date)} ·{" "}
            {article.categories?.join(" / ")}
          </div>

          <h3
            className="text-base font-bold leading-snug text-white mb-2 group-hover:text-[#376ff4] transition-colors"
            style={{ fontFamily: "var(--font-headline)", fontWeight: 600 }}
          >
            {article.title}
          </h3>

          <p
            className="text-xs leading-relaxed text-white/70 line-clamp-2 mb-3"
            style={{ fontFamily: "var(--font-body)", fontWeight: 400 }}
          >
            {article.summary}
          </p>

          <div
            className="flex items-center gap-1 uppercase text-white/70 group-hover:text-[#376ff4] transition-colors mt-auto read-story-link-dark"
            style={{
              fontFamily: "var(--font-label)",
              fontSize: "11px",
              fontWeight: 600,
              letterSpacing: "0.12em",
            }}
          >
            Read full story
            <ArrowIcon className="h-3 w-3 rotate-180 transition-transform duration-300 group-hover:translate-x-1" />
          </div>
        </motion.a>
      </AnimatePresence>
    </div>
  );
}
