"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Loader2, X } from "lucide-react";

/**
 * The "how are we doing?" review pop-up.
 *
 * Appears at a random moment during a visit, collects a 1–10 score and an
 * optional feature request, and writes both into the same `feedback` table the
 * admin dashboard already averages — so pop-up responses and submission
 * feedback share one set of analytics.
 *
 * The rules below exist to keep this from becoming the thing people hate about
 * the site:
 *   - never before the reader has actually spent time here
 *   - only some visits, chosen at random, so it isn't a tollbooth
 *   - answered once, never asked again
 *   - dismissed, not asked again for a month
 *   - never on admin or auth routes, which aren't "the reading experience"
 */
const STORAGE_KEY = "gz:feedback";
const SNOOZE_DAYS = 30;

/** Wait at least this long, then roll a random moment inside the window. */
const MIN_DELAY_MS = 45_000;
const MAX_DELAY_MS = 120_000;
/** Fraction of eligible visits that get asked. */
const SHOW_PROBABILITY = 0.35;

const SKIP_PREFIXES = ["/admin", "/sign-in", "/sign-up"];

type Stored = { status: "submitted" | "dismissed"; at: number };

function readStored(): Stored | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Stored) : null;
  } catch {
    return null;
  }
}

function writeStored(status: Stored["status"]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ status, at: Date.now() }));
  } catch {
    /* storage unavailable — worst case the reader sees this again next visit */
  }
}

/** Has the reader already answered, or asked to be left alone recently? */
function isSuppressed(): boolean {
  const stored = readStored();
  if (!stored) return false;
  if (stored.status === "submitted") return true;
  return Date.now() - stored.at < SNOOZE_DAYS * 24 * 60 * 60 * 1000;
}

export function FeedbackPrompt() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  const skipRoute = SKIP_PREFIXES.some((p) => pathname?.startsWith(p));

  // Schedule the ask. Runs once per mount; the timer is cleared on unmount so
  // a reader who navigates away mid-countdown isn't ambushed later.
  useEffect(() => {
    // `?review=1` forces it open, skipping the delay, the dice roll and the
    // "already answered" check — otherwise previewing this means loading the
    // site and waiting up to two minutes for a 35% chance. Read off
    // window.location rather than useSearchParams(), which would opt the
    // statically-rendered home page into dynamic rendering.
    if (new URLSearchParams(window.location.search).get("review") === "1") {
      setOpen(true);
      return;
    }

    if (skipRoute || isSuppressed()) return;
    if (Math.random() > SHOW_PROBABILITY) return;

    const delay =
      MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS);
    const timer = setTimeout(() => setOpen(true), delay);
    return () => clearTimeout(timer);
  }, [skipRoute]);

  const close = useCallback(
    (reason: "dismissed" | "submitted") => {
      setOpen(false);
      writeStored(reason);
    },
    [],
  );

  // Escape closes, and focus moves into the dialog when it opens.
  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(sent ? "submitted" : "dismissed");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, sent, close]);

  async function send() {
    if (rating == null && message.trim().length === 0) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, message: message.trim() }),
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      setSent(true);
      writeStored("submitted");
      // Let the thank-you land before it disappears.
      setTimeout(() => setOpen(false), 1600);
    } catch (err) {
      console.error("Failed to send feedback:", err);
      setError("Couldn't send that. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (!open) return null;

  return (
    <div
      onClick={() => close(sent ? "submitted" : "dismissed")}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100000,
        display: "grid",
        placeItems: "center",
        padding: "1.25rem",
        background: "rgba(15, 27, 61, 0.55)",
        backdropFilter: "blur(3px)",
        WebkitBackdropFilter: "blur(3px)",
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gz-feedback-title"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "relative",
          width: "100%",
          maxWidth: "440px",
          background: "var(--paper)",
          borderTop: "3px solid #376ff4",
          border: "1px solid var(--rule-strong)",
          padding: "1.5rem 1.5rem 1.35rem",
          outline: "none",
          boxShadow: "0 18px 50px -12px rgba(15, 27, 61, 0.45)",
        }}
      >
        <button
          type="button"
          onClick={() => close(sent ? "submitted" : "dismissed")}
          aria-label="Close"
          style={{
            position: "absolute",
            top: "0.8rem",
            right: "0.8rem",
            display: "grid",
            placeItems: "center",
            width: "26px",
            height: "26px",
            background: "none",
            border: "1px solid var(--rule)",
            color: "var(--ink-60)",
            cursor: "pointer",
          }}
          className="hover:text-[#376ff4] hover:border-[#376ff4] transition-colors"
        >
          <X size={14} aria-hidden="true" />
        </button>

        {sent ? (
          <div style={{ padding: "1rem 0" }}>
            <h2 id="gz-feedback-title" style={titleStyle}>
              Thank you
            </h2>
            <p style={bodyStyle}>
              Noted and passed to the E-Cell team.
            </p>
          </div>
        ) : (
          <>
            <h2 id="gz-feedback-title" style={titleStyle}>
              How are we doing?
            </h2>
            <p style={{ ...bodyStyle, marginBottom: "1rem" }}>
              Enjoying the Gazette? Rate your experience — it takes one click.
            </p>

            <div
              role="group"
              aria-label="Rating out of 10"
              style={{ display: "flex", gap: "4px", flexWrap: "wrap", marginBottom: "0.5rem" }}
            >
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
                const selected = rating === n;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-pressed={selected}
                    style={{
                      flex: "1 1 0",
                      minWidth: "30px",
                      padding: "0.45rem 0",
                      fontFamily: "var(--font-label)",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      border: `1px solid ${selected ? "#376ff4" : "var(--rule)"}`,
                      background: selected ? "#376ff4" : "transparent",
                      color: selected ? "#fff" : "var(--ink-70)",
                      transition: "background-color 0.15s ease, border-color 0.15s ease",
                    }}
                    className={selected ? "" : "hover:border-[#376ff4] hover:text-[#376ff4]"}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontFamily: "var(--font-label)",
                fontSize: "10px",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "var(--ink-40)",
                marginBottom: "1rem",
              }}
            >
              <span>Not great</span>
              <span>Love it</span>
            </div>

            {/* The request box only appears once they've rated, so the initial
                ask is a single click rather than a form. */}
            {rating != null && (
              <div style={{ marginBottom: "1rem" }}>
                <label htmlFor="gz-feature" style={labelStyle}>
                  Anything you&apos;d like us to build?
                </label>
                <textarea
                  id="gz-feature"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="A feature, a source we're missing, anything at all — optional."
                  className="gz-input"
                  style={{ width: "100%", resize: "vertical", marginTop: "0.35rem" }}
                />
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={send}
                disabled={sending || (rating == null && message.trim().length === 0)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  padding: "0.5rem 1.15rem",
                  background: rating == null ? "var(--ink-40)" : "#376ff4",
                  color: "#fff",
                  fontFamily: "var(--font-label)",
                  fontSize: "11px",
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  border: "none",
                  cursor: rating == null ? "not-allowed" : sending ? "wait" : "pointer",
                }}
              >
                {sending && <Loader2 size={13} className="gz-spin" aria-hidden="true" />}
                Send
              </button>
              <button
                type="button"
                onClick={() => close("dismissed")}
                style={{
                  ...labelStyle,
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--ink-60)",
                }}
              >
                Not now
              </button>
            </div>

            {error && (
              <p role="alert" style={{ ...bodyStyle, color: "#c0392b", marginTop: "0.6rem", marginBottom: 0 }}>
                {error}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

const titleStyle: React.CSSProperties = {
  fontFamily: "var(--font-headline)",
  fontSize: "1.3rem",
  fontWeight: 600,
  color: "var(--ink)",
  margin: "0 0 0.4rem",
};

const bodyStyle: React.CSSProperties = {
  fontFamily: "var(--font-body)",
  fontSize: "13px",
  lineHeight: 1.55,
  color: "var(--ink-60)",
  margin: 0,
};

const labelStyle: React.CSSProperties = {
  fontFamily: "var(--font-label)",
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "var(--ink-70)",
  display: "block",
};
