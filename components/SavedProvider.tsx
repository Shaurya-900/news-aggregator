"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useAuth } from "@clerk/nextjs";

/**
 * Holds the set of article ids the current user has saved, so every bookmark
 * button on the page shares one source of truth and one network fetch.
 *
 * Wrapped around the whole app in app/layout.tsx (inside ClerkProvider). When
 * signed out it's simply an empty set and `toggle` is a no-op path — the
 * BookmarkButton routes signed-out clicks to the Clerk sign-in modal instead.
 */
interface SavedContextValue {
  savedIds: Set<string>;
  isSignedIn: boolean;
  toggle: (articleId: string) => Promise<void>;
}

const SavedContext = createContext<SavedContextValue | null>(null);

export function SavedProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  // Load the user's saved ids once auth resolves. Clearing on sign-out avoids
  // showing a previous user's bookmarks.
  useEffect(() => {
    if (!isLoaded || !isSignedIn) {
      setSavedIds(new Set());
      return;
    }
    let cancelled = false;
    fetch("/api/user/save-post")
      .then((r) => (r.ok ? r.json() : { ids: [] }))
      .then((data: { ids?: string[] }) => {
        if (!cancelled) setSavedIds(new Set((data.ids ?? []).map(String)));
      })
      .catch(() => {
        /* leave the set empty on failure */
      });
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn]);

  const toggle = useCallback(async (articleId: string) => {
    // Optimistic flip so the icon responds instantly.
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(articleId)) next.delete(articleId);
      else next.add(articleId);
      return next;
    });

    try {
      const res = await fetch("/api/user/save-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId: Number(articleId) }),
      });
      if (!res.ok) throw new Error(`save failed: ${res.status}`);
      // Reconcile with the server's authoritative result.
      const data: { saved: boolean } = await res.json();
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (data.saved) next.add(articleId);
        else next.delete(articleId);
        return next;
      });
    } catch {
      // Revert the optimistic change if the request failed.
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (next.has(articleId)) next.delete(articleId);
        else next.add(articleId);
        return next;
      });
    }
  }, []);

  return (
    <SavedContext.Provider
      value={{ savedIds, isSignedIn: Boolean(isSignedIn), toggle }}
    >
      {children}
    </SavedContext.Provider>
  );
}

export function useSaved(): SavedContextValue {
  const ctx = useContext(SavedContext);
  if (!ctx) throw new Error("useSaved must be used within a SavedProvider");
  return ctx;
}
