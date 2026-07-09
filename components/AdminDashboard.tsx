"use client";

import { useState } from "react";
import { CATEGORIES, type Article } from "@/lib/types";
import type { FeedbackAnalytics } from "@/lib/db";

/**
 * Step 2 — the full E-Cell admin dashboard. Four stacked sections:
 *   1. Add Post      — manually publish a post (optionally as a highlight)
 *   2. Feedback      — average slider score + all text comments
 *   3. Approvals     — pending user submissions, approve/reject
 *   4. All Posts     — master list with soft-delete
 * Every action calls an admin-only API that re-checks the role server-side.
 */

const CATEGORY_OPTIONS = [...CATEGORIES.filter((c) => c !== "All"), "General"];

const label: React.CSSProperties = {
  fontFamily: "var(--font-label)",
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "var(--ink-70)",
  display: "block",
  marginBottom: "0.35rem",
};
const input: React.CSSProperties = {
  width: "100%",
  padding: "0.55rem 0.7rem",
  border: "1px solid var(--rule-strong)",
  background: "var(--paper)",
  color: "var(--ink)",
  fontFamily: "var(--font-body)",
  fontSize: "14px",
  outline: "none",
};
const sectionTitle: React.CSSProperties = {
  fontFamily: "var(--font-label)",
  fontSize: "12px",
  fontWeight: 600,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--ink)",
  paddingBottom: "0.5rem",
  borderBottom: "1px solid var(--rule-strong)",
  marginBottom: "1rem",
  // Keep the title pinned while the panel body scrolls beneath it.
  position: "sticky",
  top: 0,
  background: "var(--paper)",
  zIndex: 1,
};
// Each quadrant panel: bordered, and scrolls internally so the page never does.
const panel: React.CSSProperties = {
  border: "1px solid var(--rule-strong)",
  padding: "0 1.25rem 1.25rem",
  overflowY: "auto",
  minHeight: 0,
};

export function AdminDashboard({
  initialPending,
  initialPosts,
  initialFeedback,
}: {
  initialPending: Article[];
  initialPosts: Article[];
  initialFeedback: FeedbackAnalytics;
}) {
  const [pending, setPending] = useState(initialPending);
  const [posts, setPosts] = useState(initialPosts);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // ── Add-post form state ───────────────────────────────────────────────
  const [form, setForm] = useState({
    title: "",
    url: "",
    source: "E-Cell",
    category: "General",
    summary: "",
    imageUrl: "",
    isHighlight: false,
  });
  const [addStatus, setAddStatus] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  async function addPost(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAdding(true);
    setAddStatus(null);
    try {
      const res = await fetch("/api/admin/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `Failed (${res.status})`);
      // Refresh the master list from the server so the new row (with its id) appears.
      const listRes = await fetch("/api/admin/posts");
      if (listRes.ok) setPosts((await listRes.json()).posts ?? posts);
      setForm({
        title: "",
        url: "",
        source: "E-Cell",
        category: "General",
        summary: "",
        imageUrl: "",
        isHighlight: false,
      });
      setAddStatus("Post published.");
    } catch (err) {
      setAddStatus(err instanceof Error ? err.message : "Failed to add post.");
    } finally {
      setAdding(false);
    }
  }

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
      // Approved items become live posts — refresh the master list.
      if (action === "approve") {
        const listRes = await fetch("/api/admin/posts");
        if (listRes.ok) setPosts((await listRes.json()).posts ?? posts);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  }

  async function deletePost(articleId: string) {
    if (!confirm("Hide this post from all feeds? (It can be restored later.)")) return;
    setBusyId(articleId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/posts?id=${articleId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Failed (${res.status})`);
      }
      setPosts((prev) => prev.filter((a) => a.id !== articleId));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  }

  // Hide already soft-deleted rows from the master list.
  const visiblePosts = posts.filter((p) => p.status !== "REJECTED");

  return (
    <div
      className="h-full grid grid-cols-1 lg:grid-cols-2 lg:grid-rows-2 gap-3 p-3"
      style={{ height: "100%" }}
    >
      {/* Errors float as a toast so they never disturb the fixed quadrant grid. */}
      {error && (
        <div
          role="alert"
          style={{
            position: "fixed",
            bottom: "1rem",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 50,
            background: "#c0392b",
            color: "#fff",
            fontFamily: "var(--font-body)",
            fontSize: "13px",
            padding: "0.5rem 1rem",
            boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
          }}
        >
          {error}
        </div>
      )}

      {/* ── 1. Add Post ─────────────────────────────────────────────── */}
      <section style={panel}>
        <h2 style={sectionTitle}>Add a Post</h2>
        <form onSubmit={addPost} style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
          <div>
            <label style={label} htmlFor="ap-title">Title</label>
            <input id="ap-title" style={input} required value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div style={{ display: "flex", gap: "0.9rem", flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 240px" }}>
              <label style={label} htmlFor="ap-url">Source URL</label>
              <input id="ap-url" type="url" style={input} required value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })} />
            </div>
            <div style={{ flex: "1 1 160px" }}>
              <label style={label} htmlFor="ap-source">Source name</label>
              <input id="ap-source" style={input} required value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })} />
            </div>
            <div style={{ flex: "0 1 140px" }}>
              <label style={label} htmlFor="ap-cat">Category</label>
              <select id="ap-cat" style={input} value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label style={label} htmlFor="ap-summary">Summary</label>
            <textarea id="ap-summary" style={{ ...input, minHeight: "80px", resize: "vertical" }}
              required value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </div>
          <div>
            <label style={label} htmlFor="ap-img">Image URL (optional)</label>
            <input id="ap-img" type="url" style={input} value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-80)" }}>
            <input type="checkbox" checked={form.isHighlight}
              onChange={(e) => setForm({ ...form, isHighlight: e.target.checked })} />
            Mark as E-Cell Highlight (featured in the feed for 2 days)
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <button type="submit" disabled={adding}
              style={{ padding: "0.55rem 1.3rem", background: "#0f1b3d", color: "#fff", border: "none", fontFamily: "var(--font-label)", fontSize: "12px", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", cursor: adding ? "default" : "pointer", opacity: adding ? 0.6 : 1 }}>
              {adding ? "Publishing…" : "Publish post"}
            </button>
            {addStatus && (
              <span style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: addStatus === "Post published." ? "#1e7e34" : "#c0392b" }}>
                {addStatus}
              </span>
            )}
          </div>
        </form>
      </section>

      {/* ── 2. Feedback analytics ───────────────────────────────────── */}
      <section style={panel}>
        <h2 style={sectionTitle}>Website Feedback</h2>
        <div style={{ display: "flex", gap: "2rem", alignItems: "baseline", marginBottom: "1rem" }}>
          <div>
            <div style={{ fontFamily: "var(--font-headline)", fontSize: "2.4rem", fontWeight: 700, color: "#376ff4", lineHeight: 1 }}>
              {initialFeedback.average != null ? initialFeedback.average.toFixed(1) : "—"}
              <span style={{ fontSize: "1rem", color: "var(--ink-60)" }}> / 10</span>
            </div>
            <div style={{ ...label, marginTop: "0.4rem" }}>Average rating</div>
          </div>
          <div>
            <div style={{ fontFamily: "var(--font-headline)", fontSize: "2.4rem", fontWeight: 700, color: "var(--ink)", lineHeight: 1 }}>
              {initialFeedback.count}
            </div>
            <div style={{ ...label, marginTop: "0.4rem" }}>Ratings</div>
          </div>
        </div>
        {initialFeedback.items.length === 0 ? (
          <p style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-60)", fontStyle: "italic" }}>
            No feedback yet.
          </p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {initialFeedback.items.map((f, i) => (
              <li key={i} style={{ display: "flex", gap: "0.7rem", alignItems: "flex-start", fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-80)" }}>
                <span style={{ flexShrink: 0, minWidth: "34px", textAlign: "center", fontFamily: "var(--font-label)", fontSize: "12px", fontWeight: 700, color: "#fff", background: f.rating != null ? "#376ff4" : "var(--ink-40)", padding: "2px 4px" }}>
                  {f.rating != null ? f.rating : "—"}
                </span>
                <span>{f.message}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ── 3. Pending approvals ────────────────────────────────────── */}
      <section style={panel}>
        <h2 style={sectionTitle}>Pending Submissions ({pending.length})</h2>
        {pending.length === 0 ? (
          <p style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-60)", fontStyle: "italic" }}>
            No pending submissions. 🎉
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
            {pending.map((a) => {
              const busy = busyId === a.id;
              return (
                <article key={a.id} style={{ border: "1px solid var(--rule)", padding: "0.9rem", opacity: busy ? 0.55 : 1 }}>
                  <h3 style={{ fontFamily: "var(--font-headline)", fontSize: "15px", fontWeight: 600, color: "var(--ink)", margin: "0 0 0.3rem" }}>{a.title}</h3>
                  {a.summary && <p style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-80)", margin: "0 0 0.4rem" }}>{a.summary}</p>}
                  <a href={a.url} target="_blank" rel="noopener noreferrer" style={{ fontFamily: "var(--font-label)", fontSize: "11px", color: "#376ff4", wordBreak: "break-all" }}>{a.url}</a>
                  <div style={{ display: "flex", gap: "0.6rem", marginTop: "0.6rem" }}>
                    <button type="button" disabled={busy} onClick={() => moderate(a.id, "approve")}
                      style={{ padding: "0.35rem 0.9rem", background: "#1e7e34", color: "#fff", border: "none", fontFamily: "var(--font-label)", fontSize: "11px", fontWeight: 600, textTransform: "uppercase", cursor: busy ? "default" : "pointer" }}>Approve</button>
                    <button type="button" disabled={busy} onClick={() => moderate(a.id, "reject")}
                      style={{ padding: "0.35rem 0.9rem", background: "transparent", color: "#c0392b", border: "1px solid #c0392b", fontFamily: "var(--font-label)", fontSize: "11px", fontWeight: 600, textTransform: "uppercase", cursor: busy ? "default" : "pointer" }}>Reject</button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ── 4. Master list ──────────────────────────────────────────── */}
      <section style={panel}>
        <h2 style={sectionTitle}>All Posts ({visiblePosts.length})</h2>
        <div style={{ display: "flex", flexDirection: "column" }}>
          {visiblePosts.map((a) => {
            const busy = busyId === a.id;
            return (
              <div key={a.id} style={{ display: "flex", alignItems: "center", gap: "0.7rem", padding: "0.6rem 0", borderBottom: "1px solid var(--rule)", opacity: busy ? 0.5 : 1 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <a href={a.url} target="_blank" rel="noopener noreferrer" style={{ fontFamily: "var(--font-headline)", fontSize: "14px", fontWeight: 600, color: "var(--ink)", textDecoration: "none", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.title}</a>
                  <span style={{ fontFamily: "var(--font-label)", fontSize: "10px", letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-50)" }}>
                    {a.source} · {a.sourceType}{a.isHighlight ? " · ★ highlight" : ""} · {a.status}
                  </span>
                </div>
                <button type="button" disabled={busy} onClick={() => deletePost(a.id)}
                  style={{ flexShrink: 0, padding: "0.3rem 0.8rem", background: "transparent", color: "#c0392b", border: "1px solid #c0392b", fontFamily: "var(--font-label)", fontSize: "10px", fontWeight: 600, textTransform: "uppercase", cursor: busy ? "default" : "pointer" }}>Delete</button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
