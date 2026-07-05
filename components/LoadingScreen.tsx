"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { ECellLogo } from "./ECellLogo";

const WIRE_COPY = "PRINTING TODAY'S EDITION";

function useTeletype(text: string, typeSpeed = 55, holdMs = 900, eraseSpeed = 30) {
  const [display, setDisplay] = useState("");

  useEffect(() => {
    let i = 0;
    let timeout: ReturnType<typeof setTimeout>;
    let mode: "typing" | "holding" | "erasing" = "typing";

    const tick = () => {
      if (mode === "typing") {
        i++;
        setDisplay(text.slice(0, i));
        if (i >= text.length) {
          mode = "holding";
          timeout = setTimeout(tick, holdMs);
          return;
        }
        timeout = setTimeout(tick, typeSpeed);
      } else if (mode === "holding") {
        mode = "erasing";
        timeout = setTimeout(tick, eraseSpeed);
      } else {
        i--;
        setDisplay(text.slice(0, i));
        if (i <= 0) {
          mode = "typing";
          timeout = setTimeout(tick, typeSpeed * 2);
          return;
        }
        timeout = setTimeout(tick, eraseSpeed);
      }
    };

    timeout = setTimeout(tick, typeSpeed);
    return () => clearTimeout(timeout);
  }, [text, typeSpeed, holdMs, eraseSpeed]);

  return display;
}

export function LoadingScreen() {
  const typed = useTeletype(WIRE_COPY);

  return (
    <motion.div
      className="fixed inset-0 z-[100] grid place-items-center bg-[color:var(--paper)] overflow-hidden"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: "easeInOut" }}
    >
      {/* Background Newsletter Layout Skeleton (Faded & blurred) */}
      <div
        className="absolute inset-0 select-none pointer-events-none opacity-20 dark:opacity-10 flex flex-col overflow-hidden w-full h-full"
        style={{ filter: "blur(3px)" }}
      >
        <div className="w-full flex flex-col py-4 px-8 gap-3" style={{ borderBottom: "4px double var(--rule)" }}>
          <div className="flex justify-between items-center text-[10px]">
            <div className="w-16 h-3 bg-zinc-400/30 dark:bg-zinc-600/30" />
            <div className="w-40 h-3 bg-zinc-400/30 dark:bg-zinc-600/30" />
            <div className="w-20 h-3 bg-zinc-400/30 dark:bg-zinc-600/30" />
          </div>
          <div className="h-10 bg-zinc-400/30 dark:bg-zinc-600/30 w-1/3 mx-auto mt-2" />
          <div className="h-6 bg-zinc-300/30 dark:bg-zinc-700/30 w-1/2 mx-auto" />
        </div>

        <div className="flex-1 flex px-8 py-6 gap-6 w-full max-w-7xl mx-auto overflow-hidden">
          <div className="hidden md:flex flex-col w-1/4 gap-6 border-r border-[color:var(--rule)] pr-6">
            <div className="h-4 bg-zinc-400/30 dark:bg-zinc-600/30 w-1/2" />
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex flex-col gap-2 pb-4 border-b border-[color:var(--rule-soft)]">
                <div className="h-3 bg-zinc-300/30 dark:bg-zinc-700/30 w-1/3" />
                <div className="h-4 bg-zinc-400/30 dark:bg-zinc-600/30 w-full" />
                <div className="h-3 bg-zinc-300/30 dark:bg-zinc-700/30 w-5/6" />
              </div>
            ))}
          </div>
          <div className="flex-1 flex flex-col gap-6">
            <div className="h-4 bg-zinc-400/30 dark:bg-zinc-600/30 w-1/3" />
            <div className="h-48 bg-zinc-300/30 dark:bg-zinc-700/30 w-full" />
            <div className="h-6 bg-zinc-400/30 dark:bg-zinc-600/30 w-3/4" />
            <div className="h-4 bg-zinc-300/30 dark:bg-zinc-700/30 w-full" />
          </div>
          <div className="hidden lg:flex flex-col w-1/3 gap-6 border-l border-[color:var(--rule)] pl-6">
            <div className="border border-[color:var(--rule)] p-4 flex flex-col gap-3 min-h-[160px] bg-zinc-400/10 dark:bg-zinc-600/10">
              <div className="flex justify-between items-center">
                <div className="h-3 bg-zinc-400/30 dark:bg-zinc-600/30 w-1/3" />
                <div className="flex gap-1">
                  <div className="w-8 h-1.5 bg-[#376ff4]/30" />
                  <div className="w-4 h-1.5 bg-zinc-400/30" />
                  <div className="w-4 h-1.5 bg-zinc-400/30" />
                </div>
              </div>
              <div className="h-3 bg-zinc-300/30 dark:bg-zinc-700/30 w-1/2" />
              <div className="h-5 bg-zinc-400/30 dark:bg-zinc-600/30 w-full" />
              <div className="h-3 bg-zinc-300/30 dark:bg-zinc-700/30 w-5/6" />
            </div>
            <div className="border border-[color:var(--rule)] p-4 flex flex-col gap-3 min-h-[140px] bg-zinc-400/10 dark:bg-zinc-600/10">
              <div className="h-3 bg-zinc-400/30 dark:bg-zinc-600/30 w-1/3" />
              <div className="h-4 bg-zinc-300/30 dark:bg-zinc-700/30 w-full" />
              <div className="h-4 bg-zinc-300/30 dark:bg-zinc-700/30 w-5/6" />
            </div>
          </div>
        </div>
      </div>

      {/* Center Loading Card */}
      <div
        className="relative z-10 p-8 bg-[color:var(--paper)] border border-[color:var(--rule)] flex flex-col items-center gap-4 text-center max-w-sm w-full mx-4 shadow-[0_12px_40px_rgba(22, 46, 147, 0.25)]"
        style={{ borderRadius: "0px" }}
      >
        {/* E-Cell Logo Shield */}
        <ECellLogo className="h-14 w-14 mb-1" />

        {/* E-Cell Gazette wordmark */}
        <h1
          style={{
            color: "var(--ink)",
            fontSize: "2.5rem",
            lineHeight: 1.1,
            fontFamily: "'Engravers Old English', 'Old English Text MT', var(--font-old-english), serif",
            margin: 0,
            whiteSpace: "nowrap",
            fontWeight: 700,
          }}
        >
          E-Cell Gazette
        </h1>

        {/* Wire copy: a single teletype line, like AP wire copy coming through */}
        <div
          className="mt-3 pt-3 w-full flex items-center justify-center gap-[2px]"
          style={{ borderTop: "1px solid var(--rule)" }}
        >
          <span
            className="text-[11px] tracking-[0.18em] uppercase"
            style={{ fontFamily: "var(--font-body)", color: "var(--ink-70)" }}
          >
            {typed}
          </span>
          <motion.span
            className="inline-block w-[6px] h-[12px]"
            style={{ background: "#376ff4" }}
            animate={{ opacity: [1, 1, 0, 0] }}
            transition={{ duration: 0.9, repeat: Infinity, times: [0, 0.5, 0.5, 1], ease: "linear" }}
          />
        </div>
      </div>
    </motion.div>
  );
}