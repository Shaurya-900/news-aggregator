"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp } from "lucide-react";

export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    const handleScroll = (e: Event) => {
      const target = e.target;
      let top = 0;
      if (target === document || target === window.document) {
        top = window.scrollY || document.documentElement.scrollTop || 0;
      } else if (target instanceof HTMLElement) {
        top = target.scrollTop || 0;
      }
      setVisible(top > 400);
    };

    window.addEventListener("scroll", handleScroll, { capture: true });
    return () => {
      window.removeEventListener("scroll", handleScroll, { capture: true });
    };
  }, []);

  const handleScrollToTop = () => {
    const main = document.querySelector("main");
    if (main) {
      main.scrollTo({ top: 0, behavior: "smooth" });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const buttonStyle: React.CSSProperties = {
    position: "fixed",
    bottom: "24px",
    left: 0,
    right: 0,
    marginLeft: "auto",
    marginRight: "auto",
    zIndex: 40,
    display: "grid",
    placeItems: "center",
    width: "42px",
    height: "42px",
    borderRadius: "50%",
    border: isHovered
      ? "1px solid var(--color-brand)"
      : "1px solid var(--rule)",
    background: isHovered
      ? "color-mix(in srgb, var(--paper) 95%, transparent)"
      : "color-mix(in srgb, var(--paper) 80%, transparent)",
    color: isHovered ? "var(--color-brand)" : "var(--ink-70)",
    backdropFilter: "blur(6px)",
    WebkitBackdropFilter: "blur(6px)",
    boxShadow: "0 4px 12px rgba(15, 27, 61, 0.12)",
    cursor: "pointer",
    outline: "none",
    transform: isActive ? "scale(0.95)" : isHovered ? "scale(1.05)" : "scale(1)",
    transition: "border-color 0.2s ease, background 0.2s ease, color 0.2s ease, transform 0.15s ease",
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          onClick={handleScrollToTop}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => {
            setIsHovered(false);
            setIsActive(false);
          }}
          onMouseDown={() => setIsActive(true)}
          onMouseUp={() => setIsActive(false)}
          aria-label="Back to top"
          style={buttonStyle}
        >
          <ArrowUp style={{ width: 18, height: 18 }} strokeWidth={2.5} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
