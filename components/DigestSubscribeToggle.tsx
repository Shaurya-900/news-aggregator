"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Mail } from "lucide-react";
import type { Category } from "@/lib/types";

/**
 * "Email me these topics weekly" toggle, shown under the settled For You
 * topic list.
 *
 * Deliberately its own component rather than folded into InterestPicker:
 * subscription state (loading / subscribed / saving / error) is unrelated to
 * the topic-editing state InterestPicker already juggles, and this needs to
 * disappear entirely once interests are empty, which reads more clearly as a
 * sibling that hides itself than as a conditional deep inside another
 * component's JSX.
 */
export function DigestSubscribeToggle({ interests }: { interests: Category[] }) {
  const [loaded, setLoaded] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/user/digest")
      .then((r) => (r.ok ? r.json() : { subscribed: false }))
      .then((data: { subscribed?: boolean }) => {
        if (!cancelled) setSubscribed(Boolean(data.subscribed));
      })
      .catch(() => {
        /* leave unsubscribed; the toggle below still works either way */
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // No topics chosen — nothing to build a digest from, and the toggle would
  // just be confusing sitting above an empty list. See lib/digest.ts:
  // selectDigestArticles already returns [] for an empty interest set, so an
  // existing subscriber who clears their topics simply stops receiving mail
  // without needing to separately unsubscribe.
  if (interests.length === 0) return null;

  async function toggle() {
    setBusy(true);
    setError(null);
    const next = !subscribed;
    try {
      const res = await fetch("/api/user/digest", {
        method: next ? "POST" : "DELETE",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error ?? `Request failed: ${res.status}`);
      }
      setSubscribed(next);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't update that. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.6rem",
        flexWrap: "wrap",
        marginTop: "0.6rem",
        paddingTop: "0.6rem",
        borderTop: "1px solid var(--rule-soft)",
      }}
    >
      <button
        type="button"
        role="switch"
        aria-checked={subscribed}
        disabled={!loaded || busy}
        onClick={toggle}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.4rem",
          padding: "0.35rem 0.7rem",
          fontFamily: "var(--font-label)",
          fontSize: "11px",
          fontWeight: 600,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          cursor: !loaded || busy ? "wait" : "pointer",
          border: `1px solid ${subscribed ? "#376ff4" : "var(--rule)"}`,
          background: subscribed ? "#376ff4" : "transparent",
          color: subscribed ? "#fff" : "var(--ink-70)",
          opacity: !loaded ? 0.5 : 1,
          transition: "background-color 0.15s ease, border-color 0.15s ease",
        }}
      >
        {busy ? (
          <Loader2 size={12} className="gz-spin" aria-hidden="true" />
        ) : subscribed ? (
          <Check size={12} aria-hidden="true" />
        ) : (
          <Mail size={12} aria-hidden="true" />
        )}
        {subscribed ? "Emailing you weekly" : "Email me these topics weekly"}
      </button>

      {error && (
        <span
          role="alert"
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "12px",
            color: "#c0392b",
          }}
        >
          {error}
        </span>
      )}
    </div>
  );
}
