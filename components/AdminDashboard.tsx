"use client";

import { useState } from "react";
import type { Article } from "@/lib/types";

/**
 * Feature 3 — the moderation queue. Lists pending submissions with Approve /
 * Reject buttons that call /api/admin/moderate. On success the row is removed
 * from the list. The API re-checks admin role, so this UI is convenience only.
 */
export function AdminDashboard({ initialPending }: { initialPending: Article[] }) {
  const [pending, setPending] = useState<Article[]>(initialPending);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function moderate(articleId: string, action: "approve" | "reject") {
    setBusyId(articleId);
    setError(null);
    try {
      const res = await fetch("/api/admin/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId: Number(articleId), action }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Failed (${res.status})`);
      }
      setPending((prev) => prev.filter((a) => a.id !== articleId));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  }

  if (pending.length === 0) {
    return (
      <p
        style={{
          fontFamily: "var(--font-body)",
          fontSize: "14px",
          color: "var(--ink-60)",
          fontStyle: "italic",
          textAlign: "center",
          padding: "4rem 1.5rem",
        }}
      >
        No pending submissions. You're all caught up. 🎉
      </p>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "1rem",
        maxWidth: "820px",
        margin: "1.5rem auto",
        padding: "0 1.5rem",
      }}
    >
      {error && (
        <p style={{ color: "#c0392b", fontFamily: "var(--font-body)", fontSize: "13px" }}>
          {error}
        </p>
      )}

      {pending.map((article) => {
        const busy = busyId === article.id;
        return (
          <article
            key={article.id}
            style={{
              border: "1px solid var(--rule-strong)",
              padding: "1rem 1.1rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.5rem",
              opacity: busy ? 0.55 : 1,
              transition: "opacity 0.2s",
            }}
          >
            <h3
              style={{
                fontFamily: "var(--font-headline)",
                fontSize: "16px",
                fontWeight: 600,
                color: "var(--ink)",
                margin: 0,
              }}
            >
              {article.title}
            </h3>
            {article.summary && (
              <p
                style={{
                  fontFamily: "var(--font-body)",
                  fontSize: "13px",
                  color: "var(--ink-80)",
                  margin: 0,
                }}
              >
                {article.summary}
              </p>
            )}
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontFamily: "var(--font-label)",
                fontSize: "11px",
                color: "#376ff4",
                wordBreak: "break-all",
              }}
            >
              {article.url}
            </a>

            <div style={{ display: "flex", gap: "0.6rem", marginTop: "0.4rem" }}>
              <button
                type="button"
                disabled={busy}
                onClick={() => moderate(article.id, "approve")}
                style={{
                  padding: "0.4rem 1rem",
                  background: "#1e7e34",
                  color: "#fff",
                  border: "none",
                  fontFamily: "var(--font-label)",
                  fontSize: "11px",
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  cursor: busy ? "default" : "pointer",
                }}
              >
                Approve
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => moderate(article.id, "reject")}
                style={{
                  padding: "0.4rem 1rem",
                  background: "transparent",
                  color: "#c0392b",
                  border: "1px solid #c0392b",
                  fontFamily: "var(--font-label)",
                  fontSize: "11px",
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  cursor: busy ? "default" : "pointer",
                }}
              >
                Reject
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
