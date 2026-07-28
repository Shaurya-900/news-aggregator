"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  Inbox,
  MessageSquareText,
  Newspaper,
  Search,
  Share2,
  SquarePen,
  Trash2,
  X,
} from "lucide-react";
import { CATEGORIES, type Article } from "@/lib/types";
import type { FeedbackAnalytics, IngestRun, LinkedInFeedEntry } from "@/lib/db";

/**
 * Step 2 — the full E-Cell admin dashboard. Six stacked sections:
 *   1. Add Post      — manually publish a post (optionally as a highlight)
 *   2. Feedback      — average slider score + all text comments
 *   3. Feed Health   — when the ingest last ran, and which feeds are failing
 *   4. LinkedIn Feed — curate the posts the native LinkedIn widget renders
 *   5. Approvals     — pending user submissions, approve/reject
 *   6. All Posts     — master list with soft-delete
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
// Panel entrance stagger — each sheet "prints" onto the desk 90ms after the
// one before it. Fed to the CSS `admin-rise` animation via animation-delay.
const stagger = (i: number): React.CSSProperties => ({
  animationDelay: `${i * 0.09}s`,
});

/**
 * "3h ago" style stamp for the ingest log. SQLite writes `created_at` as
 * "YYYY-MM-DD HH:MM:SS" in UTC with no timezone marker, which browsers would
 * otherwise read as local time — hence the explicit "Z".
 */
function relativeTime(sqliteUtc: string): string {
  const ms = Date.parse(`${sqliteUtc.replace(" ", "T")}Z`);
  if (Number.isNaN(ms)) return "—";

  const minutes = Math.round((Date.now() - ms) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export function AdminDashboard({
  initialPending,
  initialPosts,
  initialFeedback,
  initialLinkedIn,
  initialIngestRuns,
}: {
  initialPending: Article[];
  initialPosts: Article[];
  initialFeedback: FeedbackAnalytics;
  initialLinkedIn: LinkedInFeedEntry[];
  initialIngestRuns: IngestRun[];
}) {
  // The RSS sweep is what the freshness panel is really about; a LinkedIn-only
  // run shouldn't mask a stale or failing feed.
  const lastRun =
    initialIngestRuns.find((r) => r.source === "rss") ?? initialIngestRuns[0] ?? null;
  const [pending, setPending] = useState(initialPending);
  const [posts, setPosts] = useState(initialPosts);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // ── Master-list search + status filter ────────────────────────────────
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "APPROVED" | "PENDING" | "highlight"
  >("all");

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

  // ── Curated LinkedIn feed ─────────────────────────────────────────────
  // LinkedIn blocks unauthenticated reads of a profile's post list (HTTP 999),
  // so there's no free way to auto-discover new posts — that's what the paid
  // Elfsight widget was doing. Instead an admin pastes a post's URL here and
  // the server verifies it against LinkedIn's public embed endpoint before
  // storing it. Everything in this list renders natively on the site.
  const [linkedIn, setLinkedIn] = useState(initialLinkedIn);
  const [linkedInUrl, setLinkedInUrl] = useState("");
  const [linkedInNote, setLinkedInNote] = useState("");
  const [linkedInStatus, setLinkedInStatus] = useState<string | null>(null);
  const [linkedInBusy, setLinkedInBusy] = useState(false);

  async function addLinkedInPost(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLinkedInBusy(true);
    setLinkedInStatus(null);
    try {
      const res = await fetch("/api/admin/linkedin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: linkedInUrl, note: linkedInNote }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `Failed (${res.status})`);

      const listRes = await fetch("/api/admin/linkedin");
      if (listRes.ok) setLinkedIn((await listRes.json()).entries ?? linkedIn);
      setLinkedInUrl("");
      setLinkedInNote("");
      setLinkedInStatus("Added to the feed.");
    } catch (err) {
      setLinkedInStatus(
        err instanceof Error ? err.message : "Failed to add that post.",
      );
    } finally {
      setLinkedInBusy(false);
    }
  }

  async function removeLinkedInPost(id: number) {
    if (!confirm("Remove this post from the LinkedIn feed?")) return;
    setError(null);
    try {
      const res = await fetch(`/api/admin/linkedin?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Failed (${res.status})`);
      }
      setLinkedIn((prev) => prev.filter((entry) => entry.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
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
  const livePosts = posts.filter((p) => p.status !== "REJECTED");

  // Apply the status filter, then the free-text search (title / source /
  // category). Memoised so typing stays snappy even with a long list.
  const visiblePosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return livePosts.filter((p) => {
      if (statusFilter === "highlight" && !p.isHighlight) return false;
      if (statusFilter === "APPROVED" && p.status !== "APPROVED") return false;
      if (statusFilter === "PENDING" && p.status !== "PENDING") return false;
      if (!q) return true;
      const haystack = [p.title, p.source, ...(p.categories ?? [])]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [livePosts, query, statusFilter]);

  return (
    <div style={{ padding: "0.75rem" }}>

      {/* Errors float as a toast so they never disturb the layout. */}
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

      {/* Two columns that flow independently on lg (one column on mobile), so
          panels grow to their content and the whole page scrolls as one. */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        {/* Left column */}
        <div className="flex flex-col gap-3 flex-1 min-w-0">

      {/* ── 1. Add Post ─────────────────────────────────────────────── */}
      <section className="admin-panel" style={stagger(0)}>
        <div className="admin-panel__head">
          <div className="admin-panel__titlerow">
            <span className="admin-icon"><SquarePen size={15} strokeWidth={2} /></span>
            <h2 className="admin-panel__title">Add a Post</h2>
          </div>
        </div>
        <form onSubmit={addPost} style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
          <div>
            <label style={label} htmlFor="ap-title">Title <span style={{ color: "#c0392b" }}>*</span></label>
            <input id="ap-title" className="gz-input" required value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div style={{ display: "flex", gap: "0.9rem", flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 240px" }}>
              <label style={label} htmlFor="ap-url">Source URL <span style={{ color: "#c0392b" }}>*</span></label>
              <input id="ap-url" type="url" className="gz-input" required value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })} />
            </div>
            <div style={{ flex: "1 1 160px" }}>
              <label style={label} htmlFor="ap-source">Source name <span style={{ color: "#c0392b" }}>*</span></label>
              <input id="ap-source" className="gz-input" required value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })} />
            </div>
            <div style={{ flex: "0 1 140px" }}>
              <label style={label} htmlFor="ap-cat">Category</label>
              <select id="ap-cat" className="gz-input" value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label style={label} htmlFor="ap-summary">Summary <span style={{ color: "#c0392b" }}>*</span></label>
            <textarea id="ap-summary" className="gz-input" style={{ minHeight: "80px", resize: "vertical" }}
              required value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </div>
          <div>
            <label style={label} htmlFor="ap-img">Image URL (optional)</label>
            <input id="ap-img" type="url" className="gz-input" value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-80)" }}>
            <input type="checkbox" checked={form.isHighlight}
              onChange={(e) => setForm({ ...form, isHighlight: e.target.checked })} />
            Mark as E-Cell Highlight (featured in the feed for 2 days)
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <button type="submit" disabled={adding} className="admin-btn admin-btn--primary"
              style={{ padding: "0.55rem 1.3rem", fontSize: "12px", letterSpacing: "0.1em" }}>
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
      <section className="admin-panel" style={stagger(1)}>
        <div className="admin-panel__head">
          <div className="admin-panel__titlerow">
            <span className="admin-icon"><MessageSquareText size={15} strokeWidth={2} /></span>
            <h2 className="admin-panel__title">Website Feedback</h2>
          </div>
        </div>
        <div style={{ display: "flex", gap: "2.5rem", alignItems: "flex-end", marginBottom: "1.25rem" }}>
          <div>
            <div className="admin-stat__num" style={{ color: "#376ff4" }}>
              {initialFeedback.average != null ? initialFeedback.average.toFixed(1) : "—"}
              <span style={{ fontSize: "1rem", color: "var(--ink-60)", fontWeight: 600 }}> / 10</span>
            </div>
            <span className="admin-stat__accent" />
            <div style={{ ...label, marginTop: "0.5rem" }}>Average rating</div>
          </div>
          <div>
            <div className="admin-stat__num">{initialFeedback.count}</div>
            <span className="admin-stat__accent" style={{ background: "var(--rule-strong)" }} />
            <div style={{ ...label, marginTop: "0.5rem" }}>Ratings</div>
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
                <span>
                  {/* An unsolicited request from the review pop-up is a
                      different signal from the note required on a submission,
                      so they're labelled rather than pooled. */}
                  {f.source === "prompt" && (
                    <span
                      style={{
                        fontFamily: "var(--font-label)",
                        fontSize: "9px",
                        fontWeight: 700,
                        letterSpacing: "0.1em",
                        textTransform: "uppercase",
                        color: "#376ff4",
                        border: "1px solid var(--rule-soft)",
                        padding: "1px 5px",
                        marginRight: "0.45rem",
                        whiteSpace: "nowrap",
                      }}
                    >
                      Review
                    </span>
                  )}
                  {f.message ? (
                    f.message
                  ) : (
                    <em style={{ color: "var(--ink-40)" }}>Rating only — no comment left.</em>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ── 3. Feed health ──────────────────────────────────────────── */}
      <section className="admin-panel" style={stagger(2)}>
        <div className="admin-panel__head">
          <div className="admin-panel__titlerow">
            <span className="admin-icon"><Activity size={15} strokeWidth={2} /></span>
            <h2 className="admin-panel__title">Feed Health</h2>
            {lastRun && (
              <span
                className="admin-badge"
                style={{
                  marginLeft: "auto",
                  background: lastRun.ok ? "#1e7e34" : "#c0392b",
                  color: "#fff",
                }}
              >
                {lastRun.ok ? "Healthy" : "Errors"}
              </span>
            )}
          </div>
        </div>

        {!lastRun ? (
          <p style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-60)", fontStyle: "italic" }}>
            No ingest has been recorded yet. The scheduled refresh writes here
            every few hours.
          </p>
        ) : (
          <>
            <div style={{ display: "flex", gap: "2.5rem", alignItems: "flex-end", marginBottom: "1.25rem", flexWrap: "wrap" }}>
              <div>
                <div className="admin-stat__num" style={{ color: "#376ff4" }}>{relativeTime(lastRun.created_at)}</div>
                <span className="admin-stat__accent" />
                <div style={{ ...label, marginTop: "0.5rem" }}>Last refresh</div>
              </div>
              <div>
                <div className="admin-stat__num">{lastRun.inserted}</div>
                <span className="admin-stat__accent" style={{ background: "var(--rule-strong)" }} />
                <div style={{ ...label, marginTop: "0.5rem" }}>New stories</div>
              </div>
              <div>
                <div className="admin-stat__num">
                  {lastRun.feedsProcessed - lastRun.errors.length}
                  <span style={{ fontSize: "1rem", color: "var(--ink-60)", fontWeight: 600 }}> / {lastRun.feedsProcessed}</span>
                </div>
                <span className="admin-stat__accent" style={{ background: lastRun.errors.length ? "#c0392b" : "var(--rule-strong)" }} />
                <div style={{ ...label, marginTop: "0.5rem" }}>Feeds OK</div>
              </div>
            </div>

            {lastRun.errors.length > 0 && (
              <ul style={{ listStyle: "none", padding: 0, margin: "0 0 1rem", display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                {lastRun.errors.map((e, i) => (
                  <li key={i} style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--ink-80)", borderLeft: "2px solid #c0392b", paddingLeft: "0.6rem" }}>
                    <span style={{ wordBreak: "break-all" }}>{e.feed}</span>
                    <span style={{ color: "var(--ink-60)" }}> — {e.message}</span>
                  </li>
                ))}
              </ul>
            )}

            <div style={label}>Recent runs</div>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0.4rem" }}>
              {initialIngestRuns.map((run) => (
                <li key={run.id} style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--ink-80)" }}>
                  <span style={{ flexShrink: 0, width: "8px", height: "8px", background: run.ok ? "#1e7e34" : "#c0392b" }} />
                  <span style={{ minWidth: "62px", fontFamily: "var(--font-label)", textTransform: "uppercase", fontSize: "10px", letterSpacing: "0.08em", color: "var(--ink-60)" }}>
                    {run.source}
                  </span>
                  <span style={{ color: "var(--ink-60)" }}>{relativeTime(run.created_at)}</span>
                  <span style={{ marginLeft: "auto" }}>
                    +{run.inserted} new · {(run.durationMs / 1000).toFixed(1)}s
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* ── 4. Curated LinkedIn feed ────────────────────────────────── */}
      <section className="admin-panel" style={stagger(3)}>
        <div className="admin-panel__head">
          <div className="admin-panel__titlerow">
            <span className="admin-icon"><Share2 size={15} strokeWidth={2} /></span>
            <h2 className="admin-panel__title">LinkedIn Feed</h2>
            <span className="admin-count">{linkedIn.length}</span>
          </div>
        </div>

        <p style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-60)", marginBottom: "0.9rem" }}>
          Posts shown in the “E-Cell on LinkedIn” pop-up and the sidebar. Open a
          post on LinkedIn, copy its URL from the address bar, and paste it
          below. The newest one at the top becomes “Latest from E-Cell”.
        </p>

        <form onSubmit={addLinkedInPost} style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
          <div>
            <label style={label} htmlFor="li-url">
              LinkedIn post URL <span style={{ color: "#c0392b" }}>*</span>
            </label>
            <input
              id="li-url"
              className="gz-input"
              required
              placeholder="https://www.linkedin.com/posts/…-activity-7484633102808403968-abcd"
              value={linkedInUrl}
              onChange={(e) => setLinkedInUrl(e.target.value)}
            />
          </div>
          <div>
            <label style={label} htmlFor="li-note">Internal note (optional)</label>
            <input
              id="li-note"
              className="gz-input"
              placeholder="e.g. Behind The Brand — Part 4"
              value={linkedInNote}
              onChange={(e) => setLinkedInNote(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <button
              type="submit"
              disabled={linkedInBusy}
              className="admin-btn admin-btn--primary"
              style={{ padding: "0.55rem 1.3rem", fontSize: "12px", letterSpacing: "0.1em" }}
            >
              {linkedInBusy ? "Checking…" : "Add to feed"}
            </button>
            {linkedInStatus && (
              <span style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: linkedInStatus === "Added to the feed." ? "#1e7e34" : "#c0392b" }}>
                {linkedInStatus}
              </span>
            )}
          </div>
        </form>

        {linkedIn.length === 0 ? (
          <p style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-60)", fontStyle: "italic", marginTop: "1rem" }}>
            No posts curated yet — the site is showing its default post.
          </p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: "1rem 0 0", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            {linkedIn.map((entry) => (
              <li key={entry.id} className="admin-row" style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-80)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {entry.note || entry.urn}
                  </div>
                  <a
                    href={`https://www.linkedin.com/feed/update/${entry.urn}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontFamily: "var(--font-label)", fontSize: "10px", letterSpacing: "0.06em", color: "var(--ink-60)" }}
                  >
                    {entry.urn}
                  </a>
                </div>
                <button
                  onClick={() => removeLinkedInPost(entry.id)}
                  className="admin-btn admin-btn--danger"
                  aria-label={`Remove ${entry.note || entry.urn} from the LinkedIn feed`}
                  style={{ padding: "0.35rem 0.5rem", flexShrink: 0 }}
                >
                  <Trash2 size={14} strokeWidth={2} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

        </div>
        {/* Right column */}
        <div className="flex flex-col gap-3 flex-1 min-w-0">

      {/* ── 5. Pending approvals ────────────────────────────────────── */}
      <section className="admin-panel" style={stagger(4)}>
        <div className="admin-panel__head">
          <div className="admin-panel__titlerow">
            <span className="admin-icon"><Inbox size={15} strokeWidth={2} /></span>
            <h2 className="admin-panel__title">Pending Submissions</h2>
            <span className="admin-count">{pending.length}</span>
          </div>
        </div>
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
                      className="admin-btn admin-btn--approve">Approve</button>
                    <button type="button" disabled={busy} onClick={() => moderate(a.id, "reject")}
                      className="admin-btn admin-btn--danger">Reject</button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ── 6. Master list ──────────────────────────────────────────── */}
      <section className="admin-panel" style={stagger(5)}>
        {/* Title + search + filters live together in one sticky header so the
            whole control block stays put while the row list scrolls. */}
        <div className="admin-panel__head">
          <div className="admin-panel__titlerow">
            <span className="admin-icon"><Newspaper size={15} strokeWidth={2} /></span>
            <h2 className="admin-panel__title">All Posts</h2>
            <span className="admin-count">{visiblePosts.length} of {livePosts.length}</span>
          </div>
          <div className="admin-search">
            <Search className="admin-search__icon" size={15} strokeWidth={2.2} />
            <input
              className="gz-input"
              type="search"
              placeholder="Search by title, source, or category…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search posts"
            />
            {query && (
              <button
                type="button"
                className="admin-search__clear"
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                <X size={15} strokeWidth={2.2} />
              </button>
            )}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
            {([
              ["all", "All"],
              ["APPROVED", "Live"],
              ["PENDING", "Pending"],
              ["highlight", "★ Highlights"],
            ] as const).map(([value, text]) => (
              <button
                key={value}
                type="button"
                className="admin-chip"
                data-active={statusFilter === value}
                onClick={() => setStatusFilter(value)}
              >
                {text}
              </button>
            ))}
          </div>
        </div>

        {visiblePosts.length === 0 ? (
          <p style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-60)", fontStyle: "italic", paddingTop: "0.5rem" }}>
            {query || statusFilter !== "all"
              ? "No posts match your search."
              : "No posts yet."}
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {visiblePosts.map((a) => {
              const busy = busyId === a.id;
              return (
                <div key={a.id} className="admin-row" style={{ opacity: busy ? 0.5 : 1 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <a href={a.url} target="_blank" rel="noopener noreferrer" style={{ fontFamily: "var(--font-headline)", fontSize: "14px", fontWeight: 600, color: "var(--ink)", textDecoration: "none", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.title}</a>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginTop: "0.3rem", flexWrap: "wrap" }}>
                      <span style={{ fontFamily: "var(--font-label)", fontSize: "10px", letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--ink-50)" }}>
                        {a.source}{a.sourceType ? ` · ${a.sourceType}` : ""}
                      </span>
                      {a.status === "APPROVED" && <span className="admin-badge admin-badge--approved">Live</span>}
                      {a.status === "PENDING" && <span className="admin-badge admin-badge--pending">Pending</span>}
                      {a.isHighlight && <span className="admin-badge admin-badge--highlight">★ Highlight</span>}
                    </div>
                  </div>
                  <button type="button" disabled={busy} onClick={() => deletePost(a.id)}
                    className="admin-btn admin-btn--danger admin-row__del"
                    style={{ flexShrink: 0, fontSize: "10px", padding: "0.3rem 0.75rem" }}>Delete</button>
                </div>
              );
            })}
          </div>
        )}
      </section>
        </div>
      </div>
    </div>
  );
}
