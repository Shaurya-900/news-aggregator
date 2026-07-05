"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ECellLogo } from "./ECellLogo";
import { ThemeToggle } from "./ThemeToggle";
import { Search, X, ChevronDown } from "lucide-react";

interface GlassHeaderProps {
  query: string;
  onQueryChange: (value: string) => void;
  activeCategory?: string;
  onCategoryChange?: (category: string) => void;
}

const SECTIONS = ["All", "Funding", "AI", "Web3"];

export function GlassHeader({
  query,
  onQueryChange,
  activeCategory = "All",
  onCategoryChange,
}: GlassHeaderProps) {
  const [scrollTop, setScrollTop] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Initial check
    setIsMobile(window.innerWidth < 768);

    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener("resize", handleResize);

    const handleScroll = (e: Event) => {
      // Don't track scroll if on mobile
      if (window.innerWidth < 768) {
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

  // Calculate progress: transitions fully from scroll 0 to 120px, disabled on mobile
  const progress = isMobile ? 0 : Math.min(Math.max(scrollTop / 120, 0), 1);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-IN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatMobileDate = (date: Date) => {
    return date.toLocaleDateString("en-IN", {
      weekday: "short",
      month: "short",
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
      {/* Top rule — custom double lines (thick + thin) */}
      <div style={{ display: "flex", flexDirection: "column", gap: "4px", margin: "0" }}>
        <div style={{ borderTop: "5px solid var(--rule-double)", width: "100%" }} />
        <div style={{ borderTop: "1px solid var(--rule)", width: "100%" }} />
      </div>

      {/* Meta bar (Top row) - Collapses smoothly on scroll */}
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
          className="flex items-center hidden sm:flex"
          style={{ width: "220px" }}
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
            flex: 1,
            textAlign: "center",
          }}
          className="hidden sm:block"
        >
          Shiv Nadar University · E-Cell
        </span>

        <div
          className="hidden sm:flex items-center justify-end gap-3"
          style={{ width: "220px" }}
        >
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
          >
            {formatDate(new Date())}
          </span>
          <ThemeToggle />
        </div>

        {/* Mobile-only fallback: logo + date inline, no eyebrow text */}
        <div className="flex sm:hidden items-center justify-between w-full">
          <ECellLogo className="h-7 w-auto opacity-80" />
          <div className="flex items-center gap-3">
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
            >
              {formatMobileDate(new Date())}
            </span>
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
        {/* Left Section: Smoothly moving Logo */}
        <div
          style={{
            position: "absolute",
            left: `calc(50% - (50% - 24px) * ${progress})`,
            top: "50%",
            transform: `translate(calc(-50% + 50% * ${progress}), -50%)`,
            display: "flex",
            alignItems: "center",
            whiteSpace: "nowrap",
          }}
        >
          <h1
            style={{
              color: "var(--ink)",
              fontSize: "clamp(2.2rem, 4vw, 3.2rem)", // Font size does NOT change
              lineHeight: 1,
              fontFamily: "'Engravers Old English', 'Old English Text MT', var(--font-old-english), serif",
              margin: 0,
            }}
          >
            <span style={{ fontWeight: 400 }}>E-Cell</span>
            <span
              className="gazette-logo-text"
              style={{
                marginLeft: "0.3em",
                color: "#376ff4",
                fontWeight: 700,
                fontSize: "1.3em",
                WebkitTextStroke: "0.2px rgba(22, 46, 147, 0.8)",
              }}
            >
              Gazette
            </span>
          </h1>
        </div>

        {/* Merged Navigation (Middle element on scroll, fades in and centers) */}
        <nav
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            display: progress > 0.4 ? "flex" : "none",
            justifyContent: "center",
            opacity: Math.max((progress - 0.4) / 0.6, 0), // Fades in only in the second half of scroll
            transition: "opacity 0.2s ease",
          }}
          className="hidden lg:flex"
        >
          {SECTIONS.map((section, i) => (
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
              }}
              className={`group cursor-pointer transition-colors duration-200 ${
                activeCategory === section ? "text-[#376ff4]" : "text-[color:var(--ink-70)] hover:text-[#376ff4]"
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
                <ChevronDown style={{ width: 11, height: 11 }} />
              </span>
            </button>
          ))}
        </nav>

        {/* Search (Right element) */}
        <div
          className="hidden sm:flex items-center gap-2 hover:border-[#376ff4] focus-within:border-[#376ff4] focus-within:shadow-[0_4px_12px_rgba(55,111,244,0.15)] hover:shadow-[0_2px_6px_rgba(55,111,244,0.1)] focus-within:-translate-y-[1.5px] transition-all duration-200"
          style={{
            position: "absolute",
            right: "24px",
            top: "50%",
            transform: "translateY(-50%)",
            width: "220px",
            border: "1px solid rgba(55, 111, 244, 0.6)",
            borderRadius: "0px",
            padding: "5px 12px",
            backgroundColor: "var(--paper)",
          }}
        >
          <Search
            style={{ width: 14, height: 14, color: "var(--ink-60)", flexShrink: 0 }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onQueryChange("");
            }}
            placeholder="Search stories…"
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
                  color: "#376ff4",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <X style={{ width: 13, height: 13 }} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Mobile search icon */}
        <button
          onClick={() => {
            const el = document.getElementById("mobile-search");
            el?.classList.toggle("hidden");
            el?.querySelector("input")?.focus();
          }}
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
          <Search style={{ width: 18, height: 18 }} />
        </button>
      </div>

      {/* Mobile search bar */}
      <div id="mobile-search" className="hidden sm:hidden px-6 pb-2">
        <div
          className="hover:border-[#376ff4] focus-within:border-[#376ff4] focus-within:shadow-[0_4px_12px_rgba(55,111,244,0.15)] hover:shadow-[0_2px_6px_rgba(55,111,244,0.1)] focus-within:-translate-y-[1.5px] transition-all duration-200"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            border: "1px solid rgba(55, 111, 244, 0.6)",
            borderRadius: 0,
            padding: "5px 12px",
          }}
        >
          <Search style={{ width: 14, height: 14, color: "var(--ink-60)" }} />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search stories…"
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
      </div>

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

      {/* Section nav (Bottom row) */}
      <nav
        style={{
          display: "flex",
          justifyContent: "center",
          padding: `${(1 - progress) * 11}px 0`,
          maxHeight: `${(1 - progress) * 50}px`,
          opacity: 1 - progress,
          overflow: "hidden",
        }}
      >
        {SECTIONS.map((section, i) => (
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
              <ChevronDown style={{ width: 12, height: 12 }} />
            </span>
          </button>
        ))}
      </nav>

      {/* Bottom rule — custom double lines (thin + thick) */}
      <div style={{ display: "flex", flexDirection: "column", gap: "4px", margin: "0" }} className="w-full">
        <div style={{ borderTop: "1px solid var(--rule)", width: "100%" }} />
        <div style={{ borderTop: "5px solid var(--rule-double)", width: "100%" }} />
      </div>
    </header>
  );
}