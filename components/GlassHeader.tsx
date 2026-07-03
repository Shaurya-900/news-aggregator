"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ECellLogo } from "./ECellLogo";
import { ThemeToggle } from "./ThemeToggle";
import { Search, X } from "lucide-react";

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
  return (
    <header
      style={{ backgroundColor: "var(--paper)", borderBottom: "none" }}
      className="sticky top-0 z-50"
    >
      <link
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=Pinyon+Script&family=Parisienne&family=Playfair+Display:wght@700;800;900&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;0,9..144,700;0,9..144,800;1,9..144,400&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,400&display=swap"
        rel="stylesheet"
      />

      {/* Top rule — soft hairline */}
      <div style={{ borderTop: "1px solid var(--rule-soft)", margin: "0" }} />

      {/* Meta bar */}
      <div
        className="w-full flex justify-between items-center px-6"
        style={{ padding: "9px 1.5rem" }}
      >
        <div
          className="flex items-center hidden sm:flex"
          style={{ width: "220px" }}
        >
          <ECellLogo className="h-7 w-auto opacity-80" />
        </div>

        <span
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontSize: "10px",
            letterSpacing: "0.18em",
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
              fontFamily: "'Fraunces', Georgia, serif",
              fontSize: "10px",
              letterSpacing: "0.12em",
              color: "var(--ink-60)",
            }}
          >
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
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
                fontFamily: "'Fraunces', Georgia, serif",
                fontSize: "10px",
                letterSpacing: "0.12em",
                color: "var(--ink-60)",
              }}
            >
              {new Date().toLocaleDateString("en-IN", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </span>
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Thin rule */}
      <div style={{ borderTop: "1px solid var(--rule-soft)", margin: "0" }} />

      {/* Masthead + search */}
      <div
        className="w-full flex items-center justify-between px-6"
        style={{ padding: "22px 1.5rem" }}
      >
        <div className="hidden sm:block" style={{ width: "220px" }} />

        <h1
          style={{
            color: "var(--ink)",
            fontSize: "clamp(1.6rem, 3.3vw, 2.6rem)",
            lineHeight: 1,
            textAlign: "center",
            flex: 1,
            whiteSpace: "nowrap",
          }}
        >
          {/* "E-Cell" elegant serif + "Gazette" delicate script with swoosh */}
          <span
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontWeight: 600,
              letterSpacing: "0.01em",
            }}
          >
            E-Cell
          </span>
          <span
            style={{
              position: "relative",
              display: "inline-block",
              marginLeft: "0.3em",
              transform: "translateY(0.08em)",
            }}
          >
            <span
              style={{
                fontFamily: "'Pinyon Script', cursive",
                fontSize: "1.95em",
                color: "#376ff4",
                lineHeight: 1,
              }}
            >
              Gazette
            </span>
            <svg
              viewBox="0 0 200 12"
              preserveAspectRatio="none"
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "-3%",
                bottom: "-0.02em",
                width: "106%",
                height: "0.3em",
                overflow: "visible",
              }}
              fill="none"
            >
              <path
                d="M3 8 C46 3 96 3 138 6 C164 8 184 7 197 3"
                stroke="#376ff4"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </h1>

        {/* Search */}
        <div
          className="hidden sm:flex items-center gap-2 hover:border-[#376ff4] focus-within:border-[#376ff4] focus-within:shadow-[0_4px_12px_rgba(55,111,244,0.15)] hover:shadow-[0_2px_6px_rgba(55,111,244,0.1)] focus-within:-translate-y-[1.5px] transition-all duration-200"
          style={{
            width: "220px",
            border: "1px solid rgba(55, 111, 244, 0.6)",
            borderRadius: "2px",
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
              fontFamily: "'Newsreader', Georgia, serif",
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
            borderRadius: 2,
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
              fontFamily: "'Newsreader', Georgia, serif",
              fontSize: "12px",
              color: "var(--ink)",
              width: "100%",
            }}
          />
        </div>
      </div>

      {/* Thin rule */}
      <div style={{ borderTop: "1px solid var(--rule-soft)", margin: "0" }} />

      {/* Section nav */}
      <nav
        style={{ display: "flex", justifyContent: "center", padding: "11px 0" }}
      >
        {SECTIONS.map((section, i) => (
          <button
            key={section}
            onClick={() => onCategoryChange?.(section)}
            style={{
              fontFamily: "'Newsreader', Georgia, serif",
              fontSize: "11px",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              fontWeight: activeCategory === section ? 700 : 400,
              padding: "2px 20px",
              borderLeft: i === 0 ? "1px solid var(--rule)" : "none",
              borderRight: "1px solid var(--rule)",
              background: "none",
            }}
            className={`group cursor-pointer transition-colors duration-200 ${activeCategory === section ? "text-[#376ff4]" : "text-[color:var(--ink-70)] hover:text-[#376ff4]"
              }`}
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
          </button>
        ))}
      </nav>

      {/* Bottom rule — soft hairline */}
      <div style={{ borderTop: "1px solid var(--rule-soft)", margin: "0" }} />
    </header>
  );
}