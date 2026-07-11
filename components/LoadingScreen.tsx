"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { ECellLogo } from "./ECellLogo";

// Wire-room one-liners. One is picked at random on every open so no two visits
// print the same edition. Kept short and in the paper's dry newsroom voice.
const WIRE_LINES = [
  "Printing today's edition",
  "The ink is still wet",
  "Stop the presses",
  "Setting the front page",
  "Rolling the presses",
  "Gathering the wire",
  "Chasing the headlines",
  "Straight off the press",
  "Filing late copy",
  "Composing the masthead",
];

const EASE = [0.22, 1, 0.36, 1] as const;

export function LoadingScreen() {
  const reduce = useReducedMotion();

  // Pick the wire line on the client only — a random pick during render would
  // differ between the server and client HTML and trip a hydration warning.
  const [line, setLine] = useState("");
  useEffect(() => {
    setLine(WIRE_LINES[Math.floor(Math.random() * WIRE_LINES.length)]);
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-[100] grid place-items-center overflow-hidden"
      style={{ backgroundColor: "var(--paper)" }}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5, ease: "easeInOut" }}
    >
      {/* Masthead frame: a double rule up top and a single rule below that draw
          inward, so the whole viewport reads as a sheet being set. */}
      <motion.div
        className="absolute inset-x-0 top-0 origin-center"
        style={{ borderTop: "3px solid var(--rule-double)" }}
        initial={{ scaleX: reduce ? 1 : 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.7, ease: EASE }}
      />
      <motion.div
        className="absolute inset-x-0 top-[3px] origin-center"
        style={{ borderTop: "1px solid var(--rule)" }}
        initial={{ scaleX: reduce ? 1 : 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.7, ease: EASE, delay: 0.05 }}
      />
      <motion.div
        className="absolute inset-x-0 bottom-0 origin-center"
        style={{ borderTop: "2px solid var(--rule-double)" }}
        initial={{ scaleX: reduce ? 1 : 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.7, ease: EASE }}
      />

      {/* Center composition — borderless and airy, the wordmark carries it. */}
      <div className="relative z-10 flex flex-col items-center gap-5 px-6 text-center">
        {/* Logo — a quiet settle. */}
        <motion.div
          initial={reduce ? { opacity: 1 } : { scale: 0.86, opacity: 0, y: 6 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE }}
        >
          <ECellLogo className="h-12 w-12" />
        </motion.div>

        {/* Masthead — inked on left→right with a clip reveal + focus-in blur. */}
        <div className="overflow-hidden" style={{ padding: "0 0.1em" }}>
          <motion.h1
            style={{
              color: "var(--ink)",
              fontSize: "clamp(2rem, 9vw, 3rem)",
              lineHeight: 1.05,
              fontFamily:
                "'Engravers Old English', 'Old English Text MT', var(--font-old-english), serif",
              margin: 0,
              whiteSpace: "nowrap",
              fontWeight: 700,
            }}
            initial={
              reduce
                ? { opacity: 1 }
                : { clipPath: "inset(0 100% 0 0)", opacity: 0, filter: "blur(8px)" }
            }
            animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
          >
            E-Cell Gazette
          </motion.h1>
        </div>

        {/* Cobalt rule drawing out beneath the masthead. */}
        <motion.div
          className="h-[2px] origin-left"
          style={{ width: "min(72vw, 280px)", background: "#376ff4" }}
          initial={{ scaleX: reduce ? 1 : 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.6, ease: EASE, delay: 0.5 }}
        />

        {/* Rotating wire line — a clean fade-up once it's chosen. */}
        <div style={{ minHeight: "1.4em" }}>
          {line && (
            <motion.p
              key={line}
              className="text-[11px] tracking-[0.22em] uppercase"
              style={{ fontFamily: "var(--font-label)", color: "var(--ink-60)", margin: 0 }}
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE, delay: 0.35 }}
            >
              {line}
            </motion.p>
          )}
        </div>

        {/* Print bar — a determinate cobalt fill, like a sheet run through the
            press. Runs a touch faster than the ~2s min load so it reads as
            "done" just before the paper drops in. */}
        <div
          className="overflow-hidden"
          style={{ width: "min(72vw, 280px)", height: "2px", background: "var(--rule-soft)" }}
        >
          <motion.div
            className="h-full origin-left"
            style={{ width: "100%", background: "#376ff4", opacity: 0.55 }}
            initial={{ scaleX: reduce ? 1 : 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1.7, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
          />
        </div>
      </div>
    </motion.div>
  );
}
