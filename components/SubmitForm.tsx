"use client";

import { useState } from "react";

type Status = { kind: "idle" | "submitting" | "ok" | "error"; message?: string };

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

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "0.6rem 0.75rem",
  border: "1px solid var(--rule-strong)",
  background: "var(--paper)",
  color: "var(--ink)",
  fontFamily: "var(--font-body)",
  fontSize: "14px",
  outline: "none",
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
  const [url, setUrl] = useState("");
  const [feedback, setFeedback] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "submitting" });

    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, url, feedback }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setStatus({ kind: "error", message: data.error ?? "Something went wrong." });
        return;
      }

      setStatus({
        kind: "ok",
        message: "Thanks! Your article was submitted and is awaiting review.",
      });
      setTitle("");
      setContent("");
      setUrl("");
      setFeedback("");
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
        margin: "1.5rem auto",
        padding: "0 1.5rem",
      }}
    >
      <div>
        <label htmlFor="title" style={fieldLabel}>Title</label>
        <input
          id="title" style={inputStyle} value={title} required maxLength={200}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Headline of the news article"
        />
      </div>

      <div>
        <label htmlFor="content" style={fieldLabel}>Content / Summary</label>
        <textarea
          id="content" style={{ ...inputStyle, minHeight: "120px", resize: "vertical" }}
          value={content} required maxLength={2000}
          onChange={(e) => setContent(e.target.value)}
          placeholder="A short summary of the story"
        />
      </div>

      <div>
        <label htmlFor="url" style={fieldLabel}>Source URL</label>
        <input
          id="url" type="url" style={inputStyle} value={url} required
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com/the-original-article"
        />
      </div>

      <div>
        <label htmlFor="feedback" style={fieldLabel}>
          Website feedback <span style={{ color: "#c0392b" }}>*</span>
        </label>
        <textarea
          id="feedback" style={{ ...inputStyle, minHeight: "80px", resize: "vertical" }}
          value={feedback} required maxLength={1000}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Required: tell us what you think of the site — anything we can improve?"
        />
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
