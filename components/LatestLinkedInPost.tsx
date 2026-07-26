"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp } from "lucide-react";

interface LatestLinkedInPostProps {
  src: string;
  collapsedHeight?: number;
}

const SECTION_LABEL: React.CSSProperties = {
  fontFamily: "var(--font-label)",
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--ink)",
  marginBottom: "0.85rem",
  paddingBottom: "0.5rem",
  borderBottom: "1px solid var(--rule-strong)",
  display: "block",
};

export function LatestLinkedInPost({
  src,
  collapsedHeight = 350, // Default to 350px in the unscaled 504px space to crop higher up, right after the image
}: LatestLinkedInPostProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // Normalize URNs to a full embed URL if needed
  let embedUrl = src;
  if (src.startsWith("urn:")) {
    embedUrl = `https://www.linkedin.com/embed/feed/update/${src}`;
  }

  useEffect(() => {
    if (!containerRef.current) return;

    const handleResize = () => {
      if (containerRef.current) {
        const containerWidth = containerRef.current.clientWidth;
        // LinkedIn iframe's standard design width is 504px
        if (containerWidth < 504 && containerWidth > 0) {
          setScale(containerWidth / 504);
        } else {
          setScale(1);
        }
      }
    };

    // Run initial scaling calculation
    handleResize();

    // Use ResizeObserver to detect layout updates/resizes on the sidebar container
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  const originalHeight = 1824;
  const scaledHeight = originalHeight * scale;

  // NOTE/LIMITATION: Since we cannot access the internal DOM of the cross-origin
  // LinkedIn iframe, we crop by scaling the fixed unscaled pixel height.
  // Different LinkedIn posts have different layouts (title length, image aspect
  // ratio, presence of media), so this height (350px) is optimized for this
  // specific post. Future post updates may require adjusting the collapsedHeight prop.
  const scaledCollapsedHeight = collapsedHeight * scale;

  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
      <span style={SECTION_LABEL} className="px-4 sm:px-0">Latest from E-Cell</span>

      <motion.div
        ref={containerRef}
        style={{
          width: "100%",
          position: "relative",
          overflow: "hidden",
          backgroundColor: "var(--paper-deep)",
        }}
        animate={{
          height: isExpanded ? scaledHeight : scaledCollapsedHeight,
        }}
        transition={{
          duration: 0.5,
          ease: [0.16, 1, 0.3, 1], // Custom premium ease-out
        }}
      >
        <div
          style={{
            width: "504px",
            height: `${originalHeight}px`,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            position: "absolute",
            top: 0,
            left: 0,
          }}
        >
          <iframe
            src={embedUrl}
            height={originalHeight}
            width="504"
            frameBorder="0"
            allowFullScreen
            title="Embedded post"
            style={{
              border: "none",
              width: "504px",
              height: `${originalHeight}px`,
            }}
          />
        </div>

        {/* Gradient Mask Overlay when collapsed */}
        <AnimatePresence>
          {!isExpanded && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                height: "40px", // Shrunk from 100px to 40px for a tighter, shorter fade near the very bottom
                background: "linear-gradient(to bottom, transparent, var(--linkedin-fade-color, var(--paper-deep)))",
                pointerEvents: "none",
                zIndex: 2,
              }}
            />
          )}
        </AnimatePresence>
      </motion.div>

      <button
        onClick={() => setIsExpanded(!isExpanded)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "4px",
          fontFamily: "var(--font-label)",
          fontSize: "11px",
          fontWeight: 600,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--color-brand, #376ff4)",
          cursor: "pointer",
          background: "none",
          border: "none",
          padding: "0.5rem 0",
          marginTop: "0.5rem",
          alignSelf: "flex-start",
          outline: "none",
        }}
        className="hover:text-[var(--color-brand-dark, #162e93)] transition-colors group px-4 sm:px-0"
      >
        {isExpanded ? (
          <>
            Show less
            <ChevronUp className="w-3.5 h-3.5 transition-transform duration-300 group-hover:-translate-y-[2px]" />
          </>
        ) : (
          <>
            Read more
            <ChevronDown className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-y-[2px]" />
          </>
        )}
      </button>
    </div>
  );
}
