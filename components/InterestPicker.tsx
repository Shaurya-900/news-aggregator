import { useState } from "react";
import { Check, Loader2, SlidersHorizontal } from "lucide-react";
import { CATEGORIES, type Category } from "@/lib/types";
import { DigestSubscribeToggle } from "./DigestSubscribeToggle";

/**
 * Topic chooser for the "For You" tab.
 *
 * Offers the full canonical category list rather than only the categories
 * present in today's feed — a reader should be able to say "I care about IPOs"
 * on a day when there happen to be no IPO stories.
 */
const PICKABLE = [
  ...CATEGORIES.filter((c) => c !== "All"),
  "General",
] as Category[];

const labelStyle: React.CSSProperties = {
  fontFamily: "var(--font-label)",
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "var(--ink-60)",
};

function chipStyle(selected: boolean): React.CSSProperties {
  return {
    fontFamily: "var(--font-label)",
    fontSize: "11px",
    fontWeight: 600,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    padding: "0.4rem 0.75rem",
    cursor: "pointer",
    border: `1px solid ${selected ? "#376ff4" : "var(--rule)"}`,
    background: selected ? "#376ff4" : "transparent",
    color: selected ? "#fff" : "var(--ink-70)",
    display: "inline-flex",
    alignItems: "center",
    gap: "0.35rem",
    transition: "background-color 0.15s ease, border-color 0.15s ease",
  };
}

export function InterestPicker({
  interests,
  onSave,
  saving,
  error,
}: {
  interests: Category[];
  onSave: (next: Category[]) => void;
  saving: boolean;
  error: string | null;
}) {
  const [editing, setEditing] = useState(interests.length === 0);
  // Local draft so toggling chips doesn't fire a request per click.
  const [draft, setDraft] = useState<Category[]>(interests);

  function toggle(category: Category) {
    setDraft((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category],
    );
  }

  function beginEditing() {
    setDraft(interests);
    setEditing(true);
  }

  const wrapper: React.CSSProperties = {
    borderBottom: "1px solid var(--rule)",
    background: "var(--paper-deep)",
    padding: "1rem 1.5rem",
  };

  // Settled state: a one-line reminder of what's being prioritised.
  if (!editing) {
    return (
      <div style={wrapper}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          <span style={labelStyle}>Prioritising</span>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {interests.map((c) => (
              <span key={c} style={chipStyle(true)}>
                {c}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={beginEditing}
            style={{
              ...labelStyle,
              marginLeft: "auto",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#376ff4",
            }}
          >
            <SlidersHorizontal size={13} aria-hidden="true" />
            Change topics
          </button>
        </div>

        <DigestSubscribeToggle interests={interests} />
      </div>
    );
  }

  return (
    <div style={wrapper}>
      <div style={{ ...labelStyle, marginBottom: "0.7rem" }}>
        {interests.length === 0
          ? "Pick the topics you care about"
          : "Change your topics"}
      </div>

      <div
        style={{
          display: "flex",
          gap: "0.45rem",
          flexWrap: "wrap",
          marginBottom: "0.9rem",
        }}
      >
        {PICKABLE.map((category) => {
          const selected = draft.includes(category);
          return (
            <button
              key={category}
              type="button"
              onClick={() => toggle(category)}
              aria-pressed={selected}
              style={chipStyle(selected)}
            >
              {selected && <Check size={12} aria-hidden="true" />}
              {category}
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
        <button
          type="button"
          disabled={saving}
          onClick={() => {
            onSave(draft);
            setEditing(false);
          }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.4rem",
            padding: "0.5rem 1.1rem",
            background: "#0f1b3d",
            color: "#fff",
            fontFamily: "var(--font-label)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            border: "none",
            cursor: saving ? "wait" : "pointer",
            opacity: saving ? 0.7 : 1,
          }}
        >
          {saving && <Loader2 size={13} className="gz-spin" aria-hidden="true" />}
          Save topics
        </button>

        {interests.length > 0 && (
          <button
            type="button"
            onClick={() => setEditing(false)}
            style={{
              ...labelStyle,
              background: "none",
              border: "none",
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
        )}

        <span
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "12px",
            color: "var(--ink-60)",
            fontStyle: "italic",
          }}
        >
          {draft.length === 0
            ? "No topics selected — the feed stays sorted by newest."
            : "Stories in these topics move to the top."}
        </span>
      </div>

      {error && (
        <p
          role="alert"
          style={{
            marginTop: "0.6rem",
            marginBottom: 0,
            fontFamily: "var(--font-body)",
            fontSize: "12px",
            color: "#c0392b",
          }}
        >
          {error}
        </p>
      )}
    </div>
  );
}
