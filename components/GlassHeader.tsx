"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ECellLogo } from "./ECellLogo";
import { ThemeToggle } from "./ThemeToggle";
import { UserNav } from "./UserNav";
import { Search, X, ChevronDown, Sparkles } from "lucide-react";
import { FOR_YOU } from "@/lib/types";

interface GlassHeaderProps {
  query: string;
  onQueryChange: (value: string) => void;
  activeCategory?: string;
  onCategoryChange?: (category: string) => void;
  categories?: string[];
  articleCount?: number;
}

// Fallback section list for loading states or when the prop is omitted.
// New empty categories are omitted here so they never show up before articles load.
const DEFAULT_SECTIONS = ["All", "Funding", "AI", "Web3"];

export function GlassHeader({
  query,
  onQueryChange,
  activeCategory = "All",
  onCategoryChange,
  categories = DEFAULT_SECTIONS,
  articleCount,
}: GlassHeaderProps) {
  const [scrollTop, setScrollTop] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [isLg, setIsLg] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    // 640 matches Tailwind `sm` (icon-only search ↔ full search box); 1024
    // matches `lg` (the collapsed-scroll section nav). Both are tracked in
    // state so the JS-driven layout and the CSS breakpoints stay in lockstep.
    const MOBILE_BREAKPOINT = 640;
    const LG_BREAKPOINT = 1024;

    const measure = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
      setIsLg(window.innerWidth >= LG_BREAKPOINT);
    };

    // Initial check
    measure();

    const handleResize = () => measure();
    window.addEventListener("resize", handleResize);

    const handleScroll = (e: Event) => {
      // Don't track scroll if on mobile
      if (window.innerWidth < MOBILE_BREAKPOINT) {
        setScrollTop(0);
        return;
      }
      const target = e.target as HTMLElement;
      if (target) {
        const top = target.scrollTop || window.scrollY || 0;
        setScrollTop(top);
      }
    };
    window.addEventListener("scroll", handleScroll, { capture: true });

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll, { capture: true });
    };
  }, []);

  // Calculate progress: transitions fully from scroll 0 to 120px, disabled on mobile or when page has <= 2 articles to avoid jittering collapse loops
  const progress = (isMobile || (articleCount !== undefined && articleCount <= 2))
    ? 0
    : Math.min(Math.max(scrollTop / 120, 0), 1);

  // Space to reserve on the right of the masthead row so the title and nav
  // never render underneath the search UI: the mobile layout only shows a
  // small search icon (~56px incl. margin), everything ≥640px shows the
  // full 240px search box (plus its 24px right offset and a small gap).
  const searchReserve = isMobile ? 56 : 288;

  // Collapsed-scroll nav placement (see the <nav> below). TITLE_RESERVE is the
  // left gutter kept clear for the fully-collapsed masthead title; NAV_REVEAL is
  // the progress past which the title has shrunk enough for the nav to appear.
  // The nav scrolls inside its box, so these don't depend on the section count.
  const TITLE_RESERVE = 210;
  const NAV_REVEAL = 0.92;

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-IN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };


  return (
    <header
      style={{
        backgroundColor: "var(--paper)",
        boxShadow: progress > 0.5 ? "0 4px 12px rgba(0, 0, 0, 0.05)" : "none",
      }}
      className={isMobile ? "relative z-50" : "sticky top-0 z-50"}
    >
      {/* Top rule  */}
      <div style={{ display: "flex", flexDirection: "column", gap: "4px", margin: "0" }}>
        <div style={{ borderTop: "3px solid var(--rule-double)", width: "100%" }} />
        <div style={{ borderTop: "1px solid var(--rule)", width: "100%" }} />
      </div>

      {/* Meta bar  */}
      <div
        style={{
          maxHeight: `${(1 - progress) * 50}px`,
          opacity: 1 - progress,
          overflow: "hidden",
          padding: `${(1 - progress) * 9}px 1.5rem`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
        className="w-full px-6"
      >
        <div
          className="items-center hidden sm:flex"
          style={{ flex: "1 1 0" }}
        >
          <ECellLogo className="h-7 w-auto opacity-80" />
        </div>

        <span
          style={{
            fontFamily: "var(--font-label)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--ink-60)",
            flex: "0 0 auto",
            textAlign: "center",
            whiteSpace: "nowrap",
          }}
          // Only from lg: on tablet the eyebrow + user-nav don't both fit and
          // the two collide, so the eyebrow is dropped until there's real room.
          className="hidden lg:block"
        >
          Shiv Nadar University · E-Cell
        </span>

        <div
          className="hidden sm:flex items-center justify-end gap-3"
          style={{ flex: "1 1 0" }}
        >
          <UserNav />
          <span
            suppressHydrationWarning
            style={{
              fontFamily: "var(--font-label)",
              fontSize: "11px",
              fontWeight: 600,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "var(--ink-60)",
            }}
            className="hidden xl:inline"
          >
            {formatDate(new Date())}
          </span>
          <ThemeToggle />
        </div>

        {/* Mobile-only fallback: logo + date inline, no eyebrow text */}
        <div className="flex sm:hidden items-center justify-between w-full">
          <ECellLogo className="h-7 w-auto opacity-80" />
          <div className="flex items-center gap-3">
            <UserNav />
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Thin rule below meta bar */}
      <div
        style={{
          borderTop: `1px solid rgba(22, 46, 147, ${0.4 * (1 - progress)})`,
          margin: "0",
        }}
      />

      {/* Masthead + search (Middle row) */}
      <div
        className="w-full"
        style={{
          position: "relative",
          // Height transitions from 104px to 86px (taller than before to give padding above and below)
          height: `${86 + (1 - progress) * 18}px`,
          backgroundColor: "var(--paper)",
          overflow: "hidden",
        }}
      >
        {/* Masthead title zone. On lg the zone spans the full width so the
            title sits centered on the *page* (at ≥1024 the title is narrow
            enough that a page-centered masthead still clears the right-hand
            search box). Below lg the zone stops at the search reserve so the
            title can't slide under the box on tighter screens. */}
        <div
          className="masthead-title-zone"
          style={{
            position: "absolute",
            left: "24px",
            right: isLg ? "24px" : `${searchReserve}px`,
            top: 0,
            bottom: 0,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: `calc(50% - 50% * ${progress})`,
              top: "50%",
              transform: `translate(calc(-50% + 50% * ${progress}), -50%)`,
              display: "flex",
              alignItems: "center",
              whiteSpace: "nowrap",
              maxWidth: "100%",
            }}
          >
            <h1
              style={{
                color: "var(--ink)",
                // Floor lowered so the Old-English title fits ≤375px without being
                // clipped by the overflow-hidden masthead (was 2.6rem → overflowed).
                // The clamp *max* shrinks 3.8rem → 1.8rem as the header collapses
                // (progress 0→1), freeing horizontal room so the collapsed nav has
                // somewhere to sit without running under this (wide) gothic title.
                // Floor/vw are untouched, so the mobile sizing is unchanged.
                fontSize: `clamp(1.6rem, 7.5vw, ${3.8 - 2.0 * progress}rem)`,
                lineHeight: 1,
                fontFamily: "'Engravers Old English', 'Old English Text MT', var(--font-old-english), serif",
                margin: 0,
                fontWeight: 700,
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: "100%",
              }}
            >
              E-Cell Gazette
            </h1>
          </div>
        </div>

        {/* Merged Navigation (collapsed-scroll section nav, lg+ only). Lives in
            a box bounded left by the collapsed-title reserve and right by the
            search reserve, and scrolls horizontally inside it — so it can never
            run under the title or the search box no matter how many sections
            there are. Centered (max-content + margin auto) when it fits.
            Revealed once the title has shrunk clear (progress > NAV_REVEAL). */}
        <nav
          className="no-scrollbar"
          style={{
            position: "absolute",
            left: `${TITLE_RESERVE}px`,
            right: `${searchReserve}px`,
            top: "50%",
            transform: "translateY(-50%)",
            display: isLg && progress > NAV_REVEAL ? "block" : "none",
            opacity: Math.min(Math.max((progress - NAV_REVEAL) / (1 - NAV_REVEAL), 0), 1),
            transition: "opacity 0.2s ease",
            overflowX: "auto",
            overflowY: "hidden",
          }}
        >
          <div style={{ display: "flex", width: "max-content", margin: "0 auto" }}>
            {categories.map((section) => (
              <button
                key={section}
                onClick={() => onCategoryChange?.(section)}
                style={{
                  fontFamily: "var(--font-label)",
                  fontSize: "11px",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  fontWeight: 600,
                  padding: "2px 14px",
                  borderLeft: "none",
                  borderRight: "none",
                  background: "none",
                  flexShrink: 0,
                }}
                className={`group cursor-pointer transition-colors duration-200 ${activeCategory === section ? "text-[#376ff4]" : "text-[color:var(--ink-70)] hover:text-[#376ff4]"
                  }`}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <span
                    style={{
                      borderBottom: "1.5px solid",
                      borderColor: activeCategory === section ? "#376ff4" : "transparent",
                      paddingBottom: "2px",
                      transition: "border-color 0.2s ease-out",
                    }}
                    className="group-hover:border-[#376ff4]"
                  >
                    {section}
                  </span>
                  {/* For You is a personalised view, not another topic filter.
                      The sparkle distinguishes it at a glance; every other chip
                      keeps the chevron. */}
                  {section === FOR_YOU ? (
                    // Nudged up: the label span carries 2px of padding-bottom
                    // plus its 1.5px underline, so the flex row centres icons
                    // against a box whose middle sits below the text's optical
                    // centre. A downward chevron gets away with that; a
                    // symmetrical sparkle reads as visibly low.
                    <Sparkles style={{ width: 11, height: 11, position: "relative", top: "-2px" }} />
                  ) : (
                    <ChevronDown style={{ width: 11, height: 11 }} />
                  )}
                </span>
              </button>
            ))}
          </div>
        </nav>

        {/* Desktop search (≥640px). NB: visibility is owned entirely by the
            `hidden sm:flex` classes — do NOT add an inline `display` here or it
            overrides `hidden` and the box renders on mobile too, on top of the
            masthead title. */}
        <div
          className="hidden sm:flex items-stretch hover:shadow-[0_4px_12px_rgba(55,111,244,0.15)] hover:-translate-y-[1px] transition-all duration-200 rounded-search-bar"
          style={{
            position: "absolute",
            right: "24px",
            top: "50%",
            transform: "translateY(-50%)",
            width: "240px",
            height: "34px",
            border: "2px solid #0f1b3d",
            backgroundColor: "#0f1b3d",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              backgroundColor: "var(--paper)",
              flex: 1,
              display: "flex",
              alignItems: "center",
              paddingLeft: "12px",
              paddingRight: "6px",
            }}
          >
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") onQueryChange("");
              }}
              placeholder="What's on your mind?"
              style={{
                background: "transparent",
                border: "none",
                outline: "none",
                fontFamily: "var(--font-label)",
                fontSize: "12px",
                color: "var(--ink)",
                width: "100%",
              }}
            />
            <AnimatePresence initial={false}>
              {query && (
                <motion.button
                  key="clear"
                  type="button"
                  onClick={() => onQueryChange("")}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.15 }}
                  style={{
                    color: "#0f1b3d",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: 0,
                    marginRight: "4px",
                  }}
                >
                  <X style={{ width: 13, height: 13 }} />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
          <div
            style={{
              width: "38px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#0f1b3d",
              flexShrink: 0,
            }}
          >
            <Search style={{ width: 14, height: 14, color: "#ffffff" }} />
          </div>
        </div>

        {/* Mobile search toggle (<640px) — state-driven, opens the search row
            below. Reflects open/closed so it doubles as a close control. */}
        <button
          type="button"
          aria-label={mobileSearchOpen ? "Close search" : "Open search"}
          aria-expanded={mobileSearchOpen}
          onClick={() => setMobileSearchOpen((o) => !o)}
          className="sm:hidden text-[color:var(--ink-70)] hover:text-[#376ff4] transition-colors duration-200 cursor-pointer"
          style={{
            position: "absolute",
            right: "24px",
            top: "50%",
            transform: "translateY(-50%)",
            background: "none",
            border: "none",
          }}
        >
          {mobileSearchOpen ? <X style={{ width: 18, height: 18 }} /> : <Search style={{ width: 18, height: 18 }} />}
        </button>
      </div>

      {/* Mobile search bar (<640px) — rendered only when toggled open. */}
      {mobileSearchOpen && (
        <div className="sm:hidden px-6 pb-2">
          <div
            className="rounded-search-bar transition-all duration-200"
            style={{
              display: "flex",
              alignItems: "stretch",
              border: "2px solid #0f1b3d",
              backgroundColor: "#0f1b3d",
              height: "34px",
              overflow: "hidden",
              width: "100%",
            }}
          >
            <div
              style={{
                backgroundColor: "var(--paper)",
                flex: 1,
                display: "flex",
                alignItems: "center",
                paddingLeft: "12px",
                paddingRight: "6px",
              }}
            >
              <input
                type="text"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    onQueryChange("");
                    setMobileSearchOpen(false);
                  }
                }}
                autoFocus
                placeholder="What's on your mind?"
                style={{
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  fontFamily: "var(--font-label)",
                  fontSize: "12px",
                  color: "var(--ink)",
                  width: "100%",
                }}
              />
            </div>
            <div
              style={{
                width: "38px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#0f1b3d",
                flexShrink: 0,
              }}
            >
              <Search style={{ width: 14, height: 14, color: "#ffffff" }} />
            </div>
          </div>
        </div>
      )}

      {/* Thin rule above bottom nav */}
      <div
        style={{
          borderTop: `1px solid rgba(22, 46, 147, ${0.4 * (1 - progress)})`,
          margin: "0",
          maxHeight: `${(1 - progress) * 1}px`,
          opacity: 1 - progress,
          overflow: "hidden",
        }}
      />

      {/* Section nav. Scrolls horizontally when the sections don't fit (tablet
          / phone) instead of clipping; `width: max-content` + `margin: 0 auto`
          keeps it centered when it does fit. overflow-x scrolls, overflow-y
          stays hidden so the scroll-collapse (maxHeight) still works. */}
      <nav
        className="no-scrollbar"
        style={{
          padding: `${(1 - progress) * 11}px 0`,
          maxHeight: `${(1 - progress) * 50}px`,
          opacity: 1 - progress,
          overflowX: "auto",
          overflowY: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            width: "max-content",
            margin: "0 auto",
            padding: "0 16px",
          }}
        >
          {categories.map((section) => (
            <button
              key={section}
              onClick={() => onCategoryChange?.(section)}
              style={{
                fontFamily: "var(--font-label)",
                fontSize: "12px",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                fontWeight: 600,
                padding: "2px 20px",
                borderLeft: "none",
                borderRight: "none",
                background: "none",
                flexShrink: 0,
              }}
              className={`group cursor-pointer transition-colors duration-200 ${activeCategory === section ? "text-[#376ff4]" : "text-[color:var(--ink-70)] hover:text-[#376ff4]"
                }`}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <span
                  style={{
                    borderBottom: "1.5px solid",
                    borderColor: activeCategory === section ? "#376ff4" : "transparent",
                    paddingBottom: "2px",
                    transition: "border-color 0.2s ease-out",
                  }}
                  className="group-hover:border-[#376ff4]"
                >
                  {section}
                </span>
                {/* Mirrors the collapsed-scroll nav above: For You is a
                    personalised view, not another topic filter. */}
                {section === FOR_YOU ? (
                  // Same optical nudge as the collapsed nav above.
                  <Sparkles style={{ width: 12, height: 12, position: "relative", top: "-2px" }} />
                ) : (
                  <ChevronDown style={{ width: 12, height: 12 }} />
                )}
              </span>
            </button>
          ))}
        </div>
      </nav>

      {/* Bottom rule*/}
      <div style={{ display: "flex", flexDirection: "column", gap: "4px", margin: "0" }} className="w-full">
        <div style={{ borderTop: "1px solid var(--rule)", width: "100%" }} />
        <div style={{ borderTop: "2px solid var(--rule-double)", width: "100%" }} />
      </div>
    </header>
  );
}