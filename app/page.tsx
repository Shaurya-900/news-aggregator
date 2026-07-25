"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { GlassHeader } from "@/components/GlassHeader";
import { FeedLayout } from "@/components/FeedLayout";
import { Footer } from "@/components/Footer";
import { useLoading } from "@/components/LoadingProvider";
import { LoadingScreen } from "@/components/LoadingScreen";
import { type Article, type Category } from "@/lib/types";

export default function Home() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [active, setActive] = useState<string>("All");
  const [query, setQuery] = useState("");
  const { isLoading: loading, setIsLoading: setLoading } = useLoading();

  useEffect(() => {
    let cancelled = false;

    async function loadNews() {
      const startTime = Date.now();
      try {
        const res = await fetch("/api/news");
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const data = await res.json();
        if (!cancelled) setArticles(data.articles ?? []);
      } catch (error) {
        console.error("Failed to load news:", error);
      } finally {
        const elapsed = Date.now() - startTime;
        const delay = Math.max(2000 - elapsed, 0);
        if (!cancelled) setTimeout(() => setLoading(false), delay);
      }
    }

    loadNews();
    return () => {
      cancelled = true;
    };
  }, []);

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
        <FeedLayout articles={filteredArticles} />
        <Footer />
      </main>
    </div>
  );
}
