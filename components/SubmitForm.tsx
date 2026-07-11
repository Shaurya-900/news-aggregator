"use client";

import { useState } from "react";
import { CATEGORIES } from "@/lib/types";

type Status = { kind: "idle" | "submitting" | "ok" | "error"; message?: string };

const CATEGORY_OPTIONS = [...CATEGORIES.filter((c) => c !== "All"), "General"];

const fieldLabel: React.CSSProperties = {
  fontFamily: "var(--font-label)",
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "var(--ink-70)",
  display: "block",
  marginBottom: "0.4rem",
};

/**
 * Feature 3 — the public submission form. Every field is required, including
 * the mandatory "Website feedback". On submit it POSTs to /api/submit; the
 * article is stored as PENDING and won't appear on the feed until an admin
 * approves it.
 */
export function SubmitForm() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [source, setSource] = useState("");
  const [category, setCategory] = useState("General");
  const [image, setImage] = useState<File | null>(null);
  const [feedback, setFeedback] = useState("");
  const [rating, setRating] = useState(7);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "submitting" });

    try {
      // Multipart so we can carry the optional image file. No Content-Type
      // header — the browser sets the multipart boundary itself.
      const fd = new FormData();
      fd.set("title", title);
      fd.set("content", content);
      fd.set("source", source);
      fd.set("category", category);
      fd.set("feedback", feedback);
      fd.set("rating", String(rating));
      if (image) fd.set("image", image);

      const res = await fetch("/api/submit", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setStatus({ kind: "error", message: data.error ?? "Something went wrong." });
        return;
      }

      setStatus({
        kind: "ok",
        message: "Thanks! Your story was submitted and is awaiting review.",
      });
      setTitle("");
      setContent("");
      setSource("");
      setCategory("General");
      setImage(null);
      setFeedback("");
      setRating(7);
    } catch {
      setStatus({ kind: "error", message: "Network error — please try again." });
    }
  }

  const submitting = status.kind === "submitting";

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "1.25rem",
        maxWidth: "640px",
        margin: "1.75rem auto",
        padding: "1.75rem",
        border: "1px solid var(--rule)",
        background: "var(--paper)",
        boxShadow: "var(--shadow-fluent)",
      }}
    >
      <div>
        <label htmlFor="title" style={fieldLabel}>
          Title <span style={{ color: "#c0392b" }}>*</span>
        </label>
        <input
          id="title" className="gz-input" value={title} required maxLength={200}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Headline of your story"
        />
      </div>

      <div>
        <label htmlFor="content" style={fieldLabel}>
          Your story <span style={{ color: "#c0392b" }}>*</span>
        </label>
        <textarea
          id="content" className="gz-input" style={{ minHeight: "160px", resize: "vertical" }}
          value={content} required maxLength={5000}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write your story here — this is what readers will see."
        />
      </div>

      <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 220px" }}>
          <label htmlFor="source" style={fieldLabel}>Your name / byline (optional)</label>
          <input
            id="source" className="gz-input" value={source} maxLength={120}
            onChange={(e) => setSource(e.target.value)}
            placeholder="e.g. Aarav from E-Cell"
          />
        </div>
        <div style={{ flex: "0 1 160px" }}>
          <label htmlFor="category" style={fieldLabel}>Category</label>
          <select
            id="category" className="gz-input" value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="image" style={fieldLabel}>Cover image (optional)</label>
        <input
          id="image" type="file" accept="image/*"
          onChange={(e) => setImage(e.target.files?.[0] ?? null)}
          className="gz-input" style={{ padding: "0.5rem", cursor: "pointer" }}
        />
        {image && (
          <p style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--ink-60)", margin: "0.4rem 0 0" }}>
            Selected: {image.name} ({(image.size / 1024).toFixed(0)} KB)
          </p>
        )}
      </div>

      <div
        style={{
          borderTop: "1px solid var(--rule)",
          paddingTop: "1.25rem",
          display: "flex",
          flexDirection: "column",
          gap: "1.25rem",
        }}
      >
        <div>
          <label htmlFor="rating" style={fieldLabel}>
            How's your experience on this website? <span style={{ color: "#c0392b" }}>*</span>
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <input
              id="rating" type="range" min={1} max={10} step={1} value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              style={{ flex: 1, accentColor: "#376ff4", cursor: "pointer" }}
            />
            <span
              aria-hidden
              style={{
                minWidth: "44px",
                textAlign: "center",
                fontFamily: "var(--font-headline)",
                fontSize: "1.4rem",
                fontWeight: 700,
                color: "#376ff4",
              }}
            >
              {rating}<span style={{ fontSize: "0.8rem", color: "var(--ink-60)" }}>/10</span>
            </span>
          </div>
        </div>

      <div>
        <label htmlFor="feedback" style={fieldLabel}>
          Website feedback <span style={{ color: "#c0392b" }}>*</span>
        </label>
        <textarea
          id="feedback" className="gz-input" style={{ minHeight: "80px", resize: "vertical" }}
          value={feedback} required maxLength={1000}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Required: tell us what you think of the site — anything we can improve?"
        />
      </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        style={{
          alignSelf: "flex-start",
          padding: "0.6rem 1.4rem",
          background: "#0f1b3d",
          color: "#fff",
          border: "none",
          fontFamily: "var(--font-label)",
          fontSize: "12px",
          fontWeight: 600,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          cursor: submitting ? "default" : "pointer",
          opacity: submitting ? 0.6 : 1,
        }}
      >
        {submitting ? "Submitting…" : "Submit for review"}
      </button>

      {status.message && (
        <p
          role="status"
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "13px",
            color: status.kind === "ok" ? "#1e7e34" : "#c0392b",
            margin: 0,
          }}
        >
          {status.message}
        </p>
      )}
    </form>
  );
}
