"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth, SignInButton } from "@clerk/nextjs";
import { Sparkles } from "lucide-react";
import { GlassHeader } from "./GlassHeader";
import { FeedLayout } from "./FeedLayout";
import { Footer } from "./Footer";
import { InterestPicker } from "./InterestPicker";
import { WelcomeBanner } from "./WelcomeBanner";
import { rankForYou } from "@/lib/ranking";
import { type Article, type Category } from "@/lib/types";

/**
 * The interactive half of the home page.
 *
 * Articles arrive as a prop from the server component in app/page.tsx — this
 * component never fetches them. Everything it owns is genuinely client-side
 * state: the search box, the active chip, and the reader's own topic list.
 *
 * Splitting it out this way is what lets the feed be server-rendered: the page
 * itself stays a cacheable Server Component that reads Turso directly, while
 * the parts that need onClick/onChange live down here in the client bundle.
 */

/** Pseudo-category for the personalised tab. Not a real article category. */
export const FOR_YOU = "For You";

export function HomeFeed({ articles }: { articles: Article[] }) {
  const { isLoaded, isSignedIn } = useAuth();
  const [active, setActive] = useState<string>("All");
  const [query, setQuery] = useState("");

  const [interests, setInterests] = useState<Category[]>([]);
  const [interestsLoaded, setInterestsLoaded] = useState(false);
  const [savingInterests, setSavingInterests] = useState(false);
  const [interestsError, setInterestsError] = useState<string | null>(null);

  // Interests are per-user, so they can't ride along in the statically cached
  // page payload — they're fetched here, after hydration, from an
  // authenticated route. Signed-out readers simply never make the request.
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setInterests([]);
      setInterestsLoaded(true);
      return;
    }

    let cancelled = false;
    fetch("/api/user/interests")
      .then((r) => (r.ok ? r.json() : { interests: [] }))
      .then((data: { interests?: Category[] }) => {
        if (!cancelled) setInterests(data.interests ?? []);
      })
      .catch(() => {
        /* leave interests empty; For You degrades to recency + engagement */
      })
      .finally(() => {
        if (!cancelled) setInterestsLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn]);

  const saveInterests = useCallback(async (next: Category[]) => {
    // Optimistic: the feed re-ranks the moment the reader hits save.
    const previous = interests;
    setInterests(next);
    setSavingInterests(true);
    setInterestsError(null);

    try {
      const res = await fetch("/api/user/interests", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interests: next }),
      });
      if (!res.ok) throw new Error(`Save failed: ${res.status}`);
    } catch (error) {
      console.error("Failed to save interests:", error);
      setInterests(previous);
      setInterestsError("Couldn't save your topics. Please try again.");
    } finally {
      setSavingInterests(false);
    }
    // `interests` is read for the rollback value only; including it would
    // rebuild this callback on every change for no benefit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interests]);

  const categories = useMemo(() => {
    const rawCategories = articles.flatMap((a) => a.categories ?? []);
    const uniqueCategories = Array.from(new Set(rawCategories))
      .filter(Boolean)
      .sort();
    // For You sits right after All so it reads as a view of the same feed,
    // not as a separate section alongside Funding/AI/etc.
    return ["All", FOR_YOU, ...uniqueCategories];
  }, [articles]);

  // If the active chip disappears (e.g. the feed refreshed and that category
  // no longer has any stories), fall back to "All" rather than showing nothing.
  useEffect(() => {
    if (active !== "All" && !categories.includes(active)) {
      setActive("All");
    }
  }, [categories, active]);

  const isForYou = active === FOR_YOU;

  const visibleArticles = useMemo(() => {
    // For You spans the whole feed — it re-orders rather than filtering, so it
    // deliberately skips the category narrowing that the topic chips apply.
    const byCategory =
      active === "All" || isForYou
        ? articles
        : articles.filter((a) => a.categories?.includes(active as Category));

    const q = query.trim().toLowerCase();
    const searched = !q
      ? byCategory
      : byCategory.filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            (a.summary && a.summary.toLowerCase().includes(q)),
        );

    if (!isForYou) return searched;
    return rankForYou(searched, new Set(interests));
  }, [active, articles, query, isForYou, interests]);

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
        articleCount={visibleArticles.length}
      />

      <main style={{ flex: 1, overflowY: "auto", minWidth: 0 }} className="w-full">
        {/* Signed-out visitors only, and only until dismissed. Suppressed on
            the For You tab, where the contextual prompt below says the same
            thing more specifically — stacking both reads as nagging and pushes
            the actual headlines below the fold. */}
        {!isForYou && <WelcomeBanner onPersonalise={() => setActive(FOR_YOU)} />}

        {isForYou &&
          (!isLoaded || !interestsLoaded ? null : isSignedIn ? (
            <InterestPicker
              interests={interests}
              onSave={saveInterests}
              saving={savingInterests}
              error={interestsError}
            />
          ) : (
            <SignedOutPrompt />
          ))}

        <FeedLayout articles={visibleArticles} />
        <Footer />
      </main>
    </div>
  );
}

/**
 * For You needs an account to store topics against, so signed-out readers get
 * an explanation and a sign-in button rather than a silently ordinary feed.
 */
function SignedOutPrompt() {
  return (
    <div
      style={{
        borderBottom: "1px solid var(--rule)",
        background: "var(--paper-deep)",
        padding: "1rem 1.5rem",
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        flexWrap: "wrap",
      }}
    >
      <Sparkles size={15} style={{ color: "#376ff4" }} aria-hidden="true" />
      <span
        style={{
          fontFamily: "var(--font-body)",
          fontSize: "13px",
          color: "var(--ink-80)",
        }}
      >
        Sign in to pick your topics and get the stories you care about first.
      </span>
      <SignInButton mode="modal">
        <button
          type="button"
          style={{
            marginLeft: "auto",
            padding: "0.45rem 1rem",
            background: "#0f1b3d",
            color: "#fff",
            fontFamily: "var(--font-label)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            border: "none",
            cursor: "pointer",
          }}
        >
          Sign in
        </button>
      </SignInButton>
    </div>
  );
}
