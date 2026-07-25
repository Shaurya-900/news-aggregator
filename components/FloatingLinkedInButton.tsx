"use client";

import { useEffect, useState, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import Script from "next/script";
import { ECellLogo } from "./ECellLogo";
import { useLoading } from "./LoadingProvider";

function SkeletonCard() {
  return (
    <div className="bg-[var(--paper)] border border-[var(--rule-soft)] p-4 flex flex-col gap-4 animate-pulse">
      {/* Header (Avatar + Name) */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-[var(--ink-40)] opacity-20" />
        <div className="flex flex-col gap-2">
          <div className="w-32 h-3 bg-[var(--ink-40)] opacity-20" />
          <div className="w-20 h-2.5 bg-[var(--ink-40)] opacity-20" />
        </div>
      </div>
      {/* Body text lines */}
      <div className="flex flex-col gap-2">
        <div className="w-full h-2.5 bg-[var(--ink-40)] opacity-20" />
        <div className="w-5/6 h-2.5 bg-[var(--ink-40)] opacity-20" />
      </div>
      {/* Image block */}
      <div className="w-full h-44 bg-[var(--ink-40)] opacity-20" />
    </div>
  );
}

export function FloatingLinkedInButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [isOffscreen, setIsOffscreen] = useState(true);
  const [isFeedLoading, setIsFeedLoading] = useState(true);
  const [shouldRenderElfsight, setShouldRenderElfsight] = useState(false);
  const { isLoading } = useLoading();

  const modalRef = useRef<HTMLDivElement>(null);
  const elfsightRef = useRef<HTMLDivElement>(null);

  // Preload: delay mounting Elfsight script and div by 1.5 seconds to protect initial page paint
  useEffect(() => {
    const timer = setTimeout(() => {
      setShouldRenderElfsight(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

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

  // MutationObserver to toggle loader state
  useEffect(() => {
    if (!isOpen || !shouldRenderElfsight) return;

    // Check if the feed has already preloaded in the background
    if (elfsightRef.current && elfsightRef.current.children.length > 0) {
      setIsFeedLoading(false);
      return;
    }

    // Otherwise, show the custom loader and observe changes
    setIsFeedLoading(true);

    const observer = new MutationObserver(() => {
      if (elfsightRef.current && elfsightRef.current.children.length > 0) {
        setIsFeedLoading(false);
        observer.disconnect();
      }
    });

    if (elfsightRef.current) {
      observer.observe(elfsightRef.current, { childList: true, subtree: true });
    }

    const timer = setTimeout(() => {
      setIsFeedLoading(false);
      observer.disconnect();
    }, 4000); // 4 seconds fallback

    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [isOpen, shouldRenderElfsight]);

  return (
    <>
      {shouldRenderElfsight && (
        <Script
          src="https://elfsightcdn.com/platform.js"
          strategy="lazyOnload"
        />
      )}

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

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 bg-[var(--paper-deep)] relative">
            <AnimatePresence mode="wait">
              {isFeedLoading && (
                <motion.div
                  key="loader"
                  initial={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="w-full flex flex-col gap-4"
                >
                  <div className="flex flex-col items-center justify-center py-4 text-center">
                    <span className="font-sans text-[11px] font-semibold tracking-wider uppercase text-[var(--ink-60)] animate-pulse">
                      Loading E-Cell's latest posts…
                    </span>
                  </div>
                  <SkeletonCard />
                  <SkeletonCard />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Elfsight Container (always mounted when shouldRenderElfsight is true, hidden offscreen when loading) */}
            {shouldRenderElfsight && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: isFeedLoading ? 0 : 1 }}
                transition={{ duration: 0.3 }}
                style={
                  isFeedLoading
                    ? {
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: 0,
                        opacity: 0,
                        overflow: "hidden",
                        pointerEvents: "none",
                      }
                    : {
                        opacity: 1,
                      }
                }
              >
                <div
                  ref={elfsightRef}
                  className="elfsight-app-23133496-11ee-435f-a294-2f89971367ce"
                  data-elfsight-app-lazy
                />
              </motion.div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}
