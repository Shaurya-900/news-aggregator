"use client";
 
import { motion } from "framer-motion";
import { ECellLogo } from "./ECellLogo";
 
export function LoadingScreen() {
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
        {/* Header Skeleton Row */}
        <div className="w-full flex flex-col py-4 px-8 gap-3" style={{ borderBottom: "4px double var(--rule)" }}>
          <div className="flex justify-between items-center text-[10px]">
            <div className="w-16 h-3 bg-zinc-400/30 dark:bg-zinc-600/30" />
            <div className="w-40 h-3 bg-zinc-400/30 dark:bg-zinc-600/30" />
            <div className="w-20 h-3 bg-zinc-400/30 dark:bg-zinc-600/30" />
          </div>
          <div className="h-10 bg-zinc-400/30 dark:bg-zinc-600/30 w-1/3 mx-auto mt-2" />
          <div className="h-6 bg-zinc-300/30 dark:bg-zinc-700/30 w-1/2 mx-auto" />
        </div>
 
        {/* Main Feed Columns Skeleton */}
        <div className="flex-1 flex px-8 py-6 gap-6 w-full max-w-7xl mx-auto overflow-hidden">
          {/* Left Column (More Stories) */}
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
 
          {/* Middle Column (Top Stories) */}
          <div className="flex-1 flex flex-col gap-6">
            <div className="h-4 bg-zinc-400/30 dark:bg-zinc-600/30 w-1/3" />
            <div className="h-48 bg-zinc-300/30 dark:bg-zinc-700/30 w-full" />
            <div className="h-6 bg-zinc-400/30 dark:bg-zinc-600/30 w-3/4" />
            <div className="h-4 bg-zinc-300/30 dark:bg-zinc-700/30 w-full" />
          </div>
 
          {/* Right Column (Picks & DYK) */}
          <div className="hidden lg:flex flex-col w-1/3 gap-6 border-l border-[color:var(--rule)] pl-6">
            {/* Editor's Picks Box */}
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
 
            {/* Did You Know Box */}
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
 
        {/* E-Cell Gazette wordmark matching GlassHeader exactly */}
        <h1
          style={{
            color: "var(--ink)",
            fontSize: "2rem",
            lineHeight: 1.1,
            fontFamily: "'Engravers Old English', 'Old English Text MT', var(--font-old-english), serif",
            margin: 0,
            whiteSpace: "nowrap",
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
 
        {/* Dynamic marquee progress bar */}
        <div className="w-48 h-1 bg-[color:var(--rule-soft)] mt-4 overflow-hidden relative">
          <motion.div
            className="absolute top-0 bottom-0 left-0 bg-[#376ff4]"
            animate={{
              left: ["-100%", "100%"],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{ width: "50%" }}
          />
        </div>
 
        {/* Editorial loading text */}
        <p
          className="text-xs italic mt-2"
          style={{
            fontFamily: "var(--font-body)",
            color: "var(--ink-70)",
          }}
        >
          Curating startup stories…
        </p>
      </div>
    </motion.div>
  );
}
