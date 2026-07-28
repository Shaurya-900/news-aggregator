"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CarouselNav } from "./CarouselNav";

const CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQUOn_8yfuqDLVXuUAiTo5S0AiCP6INX0D0TEWdt73ymmFOuCtgBZE6Fogy6-V1FQcKlYnrqh4mefxW/pub?output=csv";

async function fetchFacts(): Promise<string[]> {
  try {
    const res = await fetch(CSV_URL);
    const text = await res.text();
    return text
      .split("\n")
      .map((line) => line.replace(/^"|"$/g, "").trim())
      .filter(Boolean)
      .slice(1);
  } catch {
    return [];
  }
}

/** Unbiased Fisher–Yates shuffle, then take the first n. */
function pickRandom<T>(arr: T[], n: number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

let cachedFacts: string[] | null = null;

async function getSharedFacts(): Promise<string[]> {
  if (!cachedFacts) {
    const all = await fetchFacts();
    cachedFacts = pickRandom(all, 5);
  }
  return cachedFacts;
}

export function DidYouKnowStrip() {
  const [facts, setFacts] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [isPausedManual, setIsPausedManual] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const minSwipeDistance = 50;

  useEffect(() => {
    getSharedFacts().then((picked) => setFacts(picked));
  }, []);

  useEffect(() => {
    // Detect touch/no-hover devices once on mount
    const touchCapable =
      window.matchMedia("(hover: none)").matches || "ontouchstart" in window;
    setIsTouch(touchCapable);
  }, []);

  const displayFacts = facts.slice(0, 5);
  const isPaused = paused || isPausedManual;

  // 3-second auto-advance matching the structural logic of FeaturedTextPanel
  useEffect(() => {
    if (displayFacts.length <= 1 || isPaused) return;
    intervalRef.current = setInterval(() => {
      setCurrent((prev) => (prev + 1) % displayFacts.length);
    }, 3000); // 3 seconds
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [displayFacts.length, isPaused]);

  // Handle out of bounds if facts array changes
  useEffect(() => {
    if (current >= displayFacts.length && displayFacts.length > 0) {
      setCurrent(0);
    }
  }, [displayFacts.length, current]);

  if (displayFacts.length === 0) return null;

  const fact = displayFacts[current] ?? displayFacts[0];

  const go = (delta: number) => {
    const len = displayFacts.length;
    if (len === 0) return;
    setCurrent((prev) => (((prev + delta) % len) + len) % len);
  };

  // Horizontal swipe (touch). A genuine swipe navigates; a tap (little/no
  // movement) toggles pause — so the two gestures don't fight each other.
  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };
  const onTouchMove = (e: React.TouchEvent) => setTouchEnd(e.targetTouches[0].clientX);
  const onTouchEnd = () => {
    if (touchStart === null) return;
    const distance = touchEnd === null ? 0 : touchStart - touchEnd;
    if (Math.abs(distance) > minSwipeDistance) {
      go(distance > 0 ? 1 : -1); // left-swipe → next, right-swipe → prev
    } else {
      setPaused((p) => !p);
    }
    setTouchStart(null);
    setTouchEnd(null);
  };

  // Non-touch (laptop/desktop): hover pauses, leaving resumes.
  const interactionHandlers = isTouch
    ? { onTouchStart, onTouchMove, onTouchEnd }
    : {
      onMouseEnter: () => setPaused(true),
      onMouseLeave: () => setPaused(false),
    };

  return (
    <div
      className="relative overflow-hidden flex flex-col group transition-shadow duration-300 hover:shadow-[0_12px_30px_rgba(22,46,147,0.45)]"
      style={{
        background: "var(--panel)",
        border: "1px solid var(--panel-border)",
        borderRadius: "0px",
        minHeight: "200px",
      }}
      {...interactionHandlers}
    >
      {/* top label bar */}
      <div
        className="flex items-center justify-between px-6 py-3 border-b border-white/20"
        style={{
          fontFamily: "var(--font-label)",
          fontSize: "11px",
          fontWeight: 600,
          letterSpacing: "0.12em",
        }}
      >
        {/* min-w-0 + truncate — see the note in CarouselNav. */}
        <span className="uppercase text-white/60 min-w-0 truncate">
          Did You Know
        </span>
        <CarouselNav
          count={displayFacts.length}
          current={current}
          onSelect={setCurrent}
          isPaused={isPausedManual}
          onTogglePause={() => setIsPausedManual(!isPausedManual)}
        />
      </div>

      {/* rotating fact card text block */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          initial={{ opacity: 0, y: 8 }}
          animate={{
            opacity: 1,
            y: 0,
            transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
          }}
          exit={{ opacity: 0, y: -6, transition: { duration: 0.25, ease: "easeIn" } }}
          className="flex flex-col flex-1 px-6 py-4 justify-center items-center text-center"
        >
          {/* Default changed from text-white/60 to text-white/85 for a whiter baseline */}
          <h3
            className="text-base leading-snug text-white/85 transition-colors duration-300 ease-in-out group-hover:text-white"
            style={{ fontFamily: "var(--font-body)", fontWeight: 400 }}
          >
            {fact}
          </h3>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
