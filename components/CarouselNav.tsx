import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Shared prev / next + dash indicators for the dark info panels (Editor's
 * Picks, Did You Know). Sits in each panel's top label bar. Arrows wrap around;
 * dashes jump to a slide. Rendered on a dark (navy) panel, so it's tuned white.
 */
export function CarouselNav({
  count,
  current,
  onSelect,
}: {
  count: number;
  current: number;
  /** Called with the target index (already wrapped into range). */
  onSelect: (index: number) => void;
}) {
  if (count <= 1) return null;

  const go = (index: number) => (e: React.MouseEvent) => {
    // Don't let the click bubble to the panel (which pauses / swipes).
    e.stopPropagation();
    onSelect(((index % count) + count) % count);
  };

  const arrowStyle: React.CSSProperties = {
    display: "grid",
    placeItems: "center",
    width: "18px",
    height: "18px",
    background: "none",
    border: "none",
    padding: 0,
    cursor: "pointer",
  };

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        aria-label="Previous"
        onClick={go(current - 1)}
        style={arrowStyle}
        className="text-white/50 hover:text-white transition-colors"
      >
        <ChevronLeft size={15} strokeWidth={2.25} />
      </button>

      <div className="flex gap-1 items-center">
        {Array.from({ length: count }).map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === current}
            onClick={go(i)}
            style={{
              height: "3px",
              width: i === current ? "24px" : "8px",
              backgroundColor: i === current ? "#376ff4" : "rgba(255,255,255,0.4)",
              transition: "width 0.3s ease, background-color 0.3s ease",
              border: "none",
              cursor: "pointer",
              padding: 0,
            }}
          />
        ))}
      </div>

      <button
        type="button"
        aria-label="Next"
        onClick={go(current + 1)}
        style={arrowStyle}
        className="text-white/50 hover:text-white transition-colors"
      >
        <ChevronRight size={15} strokeWidth={2.25} />
      </button>
    </div>
  );
}
