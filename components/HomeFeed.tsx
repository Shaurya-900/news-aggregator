"use client";

import { useEffect, useMemo, useState } from "react";
import { GlassHeader } from "./GlassHeader";
import { FeedLayout } from "./FeedLayout";
import { Footer } from "./Footer";
import { type Article, type Category } from "@/lib/types";

/**
 * The interactive half of the home page.
 *
 * Articles arrive as a prop from the server component in app/page.tsx — this
 * component never fetches. Everything it owns is genuinely client-side state:
 * the search box and the active category chip, plus the derived category list
 * and filtered result set.
 *
 * Splitting it out this way is what lets the feed be server-rendered: the page
 * itself can stay a Server Component that reads Turso directly, while the
 * parts that need onClick/onChange live down here in the client bundle.
 */
export function HomeFeed({ articles }: { articles: Article[] }) {
  const [active, setActive] = useState<string>("All");
  const [query, setQuery] = useState("");

  const categories = useMemo(() => {
    const rawCategories = articles.flatMap((a) => a.categories ?? []);
    const uniqueCategories = Array.from(new Set(rawCategories))
      .filter(Boolean)
      .sort();
    return ["All", ...uniqueCategories];
  }, [articles]);

  // If the active chip disappears (e.g. the feed refreshed and that category
  // no longer has any stories), fall back to "All" rather than showing nothing.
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
      <GlassHeader
        query={query}
        onQueryChange={setQuery}
        activeCategory={active}
        onCategoryChange={setActive}
        categories={categories}
        articleCount={filteredArticles.length}
      />

      <main style={{ flex: 1, overflowY: "auto", minWidth: 0 }} className="w-full">
        <FeedLayout articles={filteredArticles} />
        <Footer />
      </main>
    </div>
  );
}
