"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowIcon } from "./ArrowIcon";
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

    const itemsCount = articles.length;
    if (isLeftSwipe) {
      setCurrent((prev) => (prev + 1) % itemsCount);
    } else if (isRightSwipe) {
      setCurrent((prev) => (prev - 1 + itemsCount) % itemsCount);
    }
  };

  useEffect(() => {
    if (articles.length <= 1 || paused) return;
    intervalRef.current = setInterval(() => {
      setCurrent((prev) => (prev + 1) % articles.length);
    }, 5000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [articles.length, paused]);

  // Filtering (search/category) can shrink the list below the stored index —
  // e.g. rotation is on slide 6 and a search leaves 2 articles. Reset so we
  // never read articles[current] === undefined.
  useEffect(() => {
    if (current >= articles.length && articles.length > 0) {
      setCurrent(0);
    }
  }, [articles.length, current]);

  if (articles.length === 0) return null;

  // The effect above resets out-of-range indexes, but effects run after
  // render — fall back to the first article for that in-between frame.
  const article = articles[current] ?? articles[0];

  return (
    <div
      className="relative overflow-hidden flex flex-col transition-shadow duration-300 hover:shadow-[0_12px_30px_rgba(0,0,0,0.25)]"
      style={{
        background: "var(--panel)",
        border: "1px solid var(--panel-border)",
        borderRadius: "10px",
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
        style={{ fontFamily: "'Newsreader', Georgia, serif" }}
      >
        <span className="text-[10px] tracking-[0.2em] uppercase text-white/60">
          Editor's Picks
        </span>
        <div className="flex gap-1.5">
          {articles.slice(0, 8).map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${i === current
                  ? "bg-[#376ff4] scale-125"
                  : "bg-white/30 hover:bg-[#376ff4] hover:scale-120 cursor-pointer"
                }`}
            />
          ))}
        </div>
      </div>

      {/* rotating article */}
      <AnimatePresence mode="wait">
        <motion.a
          key={article.id}
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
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
            className="text-[10px] tracking-[0.15em] uppercase text-white/60 mb-2"
            style={{ fontFamily: "'Newsreader', Georgia, serif" }}
          >
            {article.source} · {formatDate(article.published_date)} ·{" "}
            {article.category}
          </div>

          <h3
            className="text-base font-bold leading-snug text-white mb-2 group-hover:text-[#376ff4] transition-colors"
            style={{ fontFamily: "'Fraunces', Georgia, serif" }}
          >
            {article.title}
          </h3>

          <p className="text-xs leading-relaxed text-white/70 line-clamp-2 mb-3">
            {article.summary}
          </p>

          <div
            className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-white/70 group-hover:text-[#376ff4] transition-colors mt-auto read-story-link-dark"
            style={{ fontFamily: "'Newsreader', Georgia, serif" }}
          >
            Read full story
            <ArrowIcon className="h-3 w-3 rotate-180 transition-transform duration-300 group-hover:translate-x-1" />
          </div>
        </motion.a>
      </AnimatePresence>
    </div>
  );
}
