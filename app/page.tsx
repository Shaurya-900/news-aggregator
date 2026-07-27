"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { GlassHeader } from "@/components/GlassHeader";
import { FeedLayout } from "@/components/FeedLayout";
import { FeedSkeleton } from "@/components/FeedSkeleton";
import { FeedError } from "@/components/FeedError";
import { Footer } from "@/components/Footer";
import { useLoading } from "@/components/LoadingProvider";
import { LoadingScreen } from "@/components/LoadingScreen";
import { type Article, type Category } from "@/lib/types";

/**
 * The masthead splash is a brand moment, not a progress bar, so it must never
 * *add* to the wait. It comes down as soon as the feed resolves, bounded on
 * both sides:
 *
 *  - MIN: a response that lands in 120ms would otherwise flash the splash on
 *    and straight back off, which reads as a glitch. Holding it briefly keeps
 *    the transition legible. (This replaces a flat 2000ms floor, which made
 *    every single visit — however fast the API answered — wait two seconds.)
 *  - MAX: if the database is cold or slow, stop holding the reader on a blank
 *    sheet and hand over to the skeleton feed, which at least shows structure.
 */
const SPLASH_MIN_MS = 500;
const SPLASH_MAX_MS = 2500;

export default function Home() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [active, setActive] = useState<string>("All");
  const [query, setQuery] = useState("");
  // Whether the first request has finished (either way) — drives skeleton vs.
  // real feed. Kept separate from `loading`, which only governs the splash.
  const [settled, setSettled] = useState(false);
  const [failed, setFailed] = useState(false);
  // Bumped by the retry button to re-run the fetch effect.
  const [attempt, setAttempt] = useState(0);
  const { isLoading: loading, setIsLoading: setLoading } = useLoading();

  useEffect(() => {
    let cancelled = false;
    const startedAt = Date.now();
    const timers: ReturnType<typeof setTimeout>[] = [];

    // Safety valve: never let the splash outlive SPLASH_MAX_MS.
    timers.push(
      setTimeout(() => {
        if (!cancelled) setLoading(false);
      }, SPLASH_MAX_MS),
    );

    async function loadNews() {
      try {
        const res = await fetch("/api/news");
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        setArticles(data.articles ?? []);
        setFailed(false);
      } catch (error) {
        console.error("Failed to load news:", error);
        if (!cancelled) setFailed(true);
      } finally {
        if (cancelled) return;
        setSettled(true);
        const remaining = Math.max(SPLASH_MIN_MS - (Date.now() - startedAt), 0);
        timers.push(
          setTimeout(() => {
            if (!cancelled) setLoading(false);
          }, remaining),
        );
      }
    }

    loadNews();
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [attempt, setLoading]);

  /** Re-request the feed. Skips the splash — skeletons cover the second wait. */
  function retry() {
    setFailed(false);
    setSettled(false);
    setAttempt((n) => n + 1);
  }

  const categories = useMemo(() => {
    const rawCategories = articles.flatMap((a) => a.categories ?? []);
    const uniqueCategories = Array.from(new Set(rawCategories)).filter(Boolean).sort();
    return ["All", ...uniqueCategories];
  }, [articles]);

  useEffect(() => {
    if (active !== "All" && !categories.includes(active)) {
      setActive("All");
    }
  }, [categories, active]);

  const filteredArticles = useMemo(() => {
    const byCategory =
      active === "All"
        ? articles
        : articles.filter((a) => a.categories?.includes(active as Category));

    const q = query.trim().toLowerCase();
    if (!q) return byCategory;

    // Headline matches take priority, summary is a fallback
    return byCategory.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        (a.summary && a.summary.toLowerCase().includes(q)),
    );
  }, [active, articles, query]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        // dvh tracks the *visible* viewport as mobile browser chrome shows/
        // hides, so this fixed-height shell isn't cut off (or left with a gap)
        // when the address bar collapses — the old 100vh did exactly that.
        height: "100dvh",
        overflow: "hidden",
      }}
    >
      <AnimatePresence>
        {loading && <LoadingScreen key="loading-screen" />}
      </AnimatePresence>

      <GlassHeader
        query={query}
        onQueryChange={setQuery}
        activeCategory={active}
        onCategoryChange={setActive}
        categories={categories}
        articleCount={filteredArticles.length}
      />

      <main
        style={{ flex: 1, overflowY: "auto", minWidth: 0 }}
        className="w-full"
      >
        {failed ? (
          <FeedError onRetry={retry} />
        ) : settled ? (
          <FeedLayout articles={filteredArticles} />
        ) : (
          <FeedSkeleton />
        )}
        <Footer />
      </main>
    </div>
  );
}
