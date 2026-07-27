"use client";

import { useEffect, useState, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, X } from "lucide-react";
import { ECellLogo } from "./ECellLogo";
import { useLoading } from "./LoadingProvider";
import { LinkedInPostCard, LinkedInPostSkeleton } from "./LinkedInPostCard";
import { ECELL_LINKEDIN_URLS } from "@/lib/linkedin";
import type { LinkedInEmbedPost } from "@/lib/linkedin-embed";

/**
 * "E-Cell on LinkedIn" — the floating button and its feed modal.
 *
 * This used to render Elfsight's paid widget (a <Script> from
 * elfsightcdn.com/platform.js plus an app-id div, watched by a MutationObserver
 * because we had no idea when their iframe would finish). All of that is gone:
 * the feed is now our own DOM, fed by `/api/linkedin-feed`, which hydrates
 * admin-curated post URNs through LinkedIn's public embed endpoint.
 *
 * Why curated rather than scraped: LinkedIn returns HTTP 999 to any
 * unauthenticated request for a profile or company page and blocks on IP and
 * TLS fingerprint, so no free server-side scrape is possible — that discovery
 * step is precisely what Elfsight was charging for. Admins add posts from the
 * Editor's Desk instead.
 */
export function FloatingLinkedInButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [isOffscreen, setIsOffscreen] = useState(true);
  const [posts, setPosts] = useState<LinkedInEmbedPost[] | null>(null);
  const [failed, setFailed] = useState(false);
  const { isLoading } = useLoading();

  const modalRef = useRef<HTMLDivElement>(null);

  // Fetch on first open, then keep the result. Nothing LinkedIn-related is
  // requested for visitors who never open the modal.
  useEffect(() => {
    if (!isOpen || posts || failed) return;
    const controller = new AbortController();

    async function load() {
      try {
        const res = await fetch("/api/linkedin-feed", {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const data = await res.json();
        setPosts((data.posts ?? []) as LinkedInEmbedPost[]);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load LinkedIn feed:", error);
          setFailed(true);
        }
      }
    }

    load();
    return () => controller.abort();
  }, [isOpen, posts, failed]);

  // Control off-screen overlay layout coordinates dynamically to sync with close animation
  useEffect(() => {
    if (isOpen) {
      setIsOffscreen(false);
    }
  }, [isOpen]);

  const handleAnimationComplete = () => {
    if (!isOpen) {
      setIsOffscreen(true);
    }
  };

  // Lock body scroll while open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Trap focus and close on Escape key when open
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        return;
      }

      if (e.key === "Tab" && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            last.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === last) {
            first.focus();
            e.preventDefault();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector<HTMLElement>('button[aria-label="Close modal"]');
      if (closeBtn) {
        closeBtn.focus();
      }
    }, 50);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearTimeout(timer);
    };
  }, [isOpen]);

  return (
    <>
      {/* Floating button trigger (Gated by site loading completion) */}
      <AnimatePresence>
        {!isLoading && (
          <motion.button
            key="linkedin-btn"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={() => setIsOpen(true)}
            className="floating-linkedin-btn"
            aria-label="E-Cell on LinkedIn"
          >
            <ECellLogo className="w-5 h-5 object-contain" />
            <span>E-Cell on LinkedIn</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Backdrop overlay (always mounted, positioned offscreen when offscreen) */}
      <motion.div
        animate={isOpen ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={() => setIsOpen(false)}
        className="bg-black/75 backdrop-blur-[4px] z-[99999] flex items-center justify-center p-0 md:p-6"
        style={{
          position: "fixed",
          top: isOffscreen ? "-9999px" : 0,
          left: isOffscreen ? "-9999px" : 0,
          width: isOffscreen ? 0 : "100vw",
          height: isOffscreen ? 0 : "100vh",
          visibility: isOffscreen ? "hidden" : "visible",
          pointerEvents: isOpen ? "auto" : "none",
        }}
      >
        {/* Modal Card */}
        <motion.div
          ref={modalRef}
          animate={isOpen ? { scale: 1, opacity: 1 } : { scale: 0.1, opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          onAnimationComplete={handleAnimationComplete}
          onClick={(e) => e.stopPropagation()}
          className="linkedin-modal-panel bg-[var(--paper)] border-0 md:border border-[var(--rule-strong)] w-full h-full md:w-[85vw] md:h-[85vh] flex flex-col shadow-[0_20px_60px_rgba(0,0,0,0.5)] overflow-hidden"
          style={{
            transformOrigin: "bottom right",
            borderTop: "3px solid var(--rule-double)",
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-6 pb-4 border-b border-[var(--rule-soft)] bg-[var(--paper)]"
            style={{ paddingTop: "calc(1rem + env(safe-area-inset-top, 0px))" }}
          >
            <span className="flex items-center gap-2 font-sans text-[11px] font-semibold tracking-wider uppercase text-[var(--ink)]">
              <ECellLogo className="w-8 h-8 object-contain" />
              E-Cell on LinkedIn
            </span>
            <button
              onClick={() => setIsOpen(false)}
              className="text-[var(--ink-60)] hover:text-[#c0392b] transition-colors p-1 cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body — a single column of native post cards */}
          <div className="flex-1 overflow-y-auto p-6 bg-[var(--paper-deep)]">
            <div className="mx-auto w-full max-w-[560px] flex flex-col gap-4">
              {!posts && !failed && (
                <>
                  <div className="flex flex-col items-center justify-center py-2 text-center">
                    <span className="font-sans text-[11px] font-semibold tracking-wider uppercase text-[var(--ink-60)] animate-pulse">
                      Loading E-Cell&rsquo;s latest posts…
                    </span>
                  </div>
                  <LinkedInPostSkeleton />
                  <LinkedInPostSkeleton />
                </>
              )}

              {posts?.map((post) => (
                <LinkedInPostCard
                  key={post.urn}
                  post={post}
                  collapsedLines={8}
                  maxImageHeight={420}
                />
              ))}

              {(failed || (posts && posts.length === 0)) && (
                <div
                  style={{
                    backgroundColor: "var(--paper)",
                    border: "1px solid var(--rule-soft)",
                    padding: "1.5rem",
                    textAlign: "center",
                  }}
                >
                  <p
                    style={{
                      fontFamily: "var(--font-body)",
                      fontSize: "13px",
                      color: "var(--ink-60)",
                      fontStyle: "italic",
                      margin: 0,
                    }}
                  >
                    {failed
                      ? "Couldn't load the feed right now."
                      : "No posts have been added to the feed yet."}
                  </p>
                </div>
              )}

              {/* Always offer the real profile — the curated feed is a
                  selection, not everything E-Cell has posted. */}
              <a
                href={ECELL_LINKEDIN_URLS[0]}
                target="_blank"
                rel="noopener noreferrer"
                className="self-center inline-flex items-center gap-1.5 font-sans text-[11px] font-semibold tracking-wider uppercase text-[#376ff4] py-2"
              >
                See everything on LinkedIn
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}
