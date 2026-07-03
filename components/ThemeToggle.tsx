"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

/**
 * Light/dark toggle. The actual theme is a `dark` class on <html> (set before
 * hydration by the inline script in layout.tsx); this button just flips it and
 * persists the choice.
 */
export function ThemeToggle() {
  // Render nothing theme-specific until mounted, to match SSR output.
  const [mounted, setMounted] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // localStorage unavailable (private mode) — theme still applies for the session.
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      className="hover:text-[#376ff4] transition-colors duration-200 cursor-pointer"
      style={{
        background: "none",
        border: "none",
        padding: 2,
        display: "flex",
        alignItems: "center",
        color: "var(--ink-60)",
      }}
    >
      {mounted && dark ? (
        <Sun style={{ width: 15, height: 15 }} />
      ) : (
        <Moon style={{ width: 15, height: 15 }} />
      )}
    </button>
  );
}
