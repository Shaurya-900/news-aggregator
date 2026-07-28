import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Shared pieces for the Open Graph card images (see app/opengraph-image.tsx and
 * app/story/[slug]/opengraph-image.tsx).
 *
 * These render through `next/og`, which is Satori under the hood — a subset of
 * CSS, not a browser. Two constraints drive the markup below:
 *   - every element with more than one child needs an explicit `display: flex`
 *   - there is no grid, no `gap` shorthand quirks, and no web fonts; font data
 *     has to be handed over as raw bytes
 *
 * Fonts are read from assets/ rather than reused from next/font, because
 * next/font emits .woff2 and Satori only accepts TTF/OTF/WOFF.
 */

/** Facebook/LinkedIn/WhatsApp all crop to roughly 1.91:1. */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const PAPER = "#f5f7fc";
const INK = "#0f1b3d";
const COBALT = "#376ff4";
const INK_60 = "rgba(15, 27, 61, 0.6)";

/**
 * Read the font bytes and the logo once per warm serverless instance. Node's
 * fetch can't read file: URLs, so this uses fs against process.cwd() — which
 * means assets/ and public/ must be traced into the deployed function bundle
 * (see outputFileTracingIncludes in next.config.mjs).
 */
let assetsPromise: Promise<{
  fraunces: Buffer;
  unifraktur: Buffer;
  logoDataUri: string;
}> | null = null;

export function loadOgAssets() {
  if (!assetsPromise) {
    assetsPromise = (async () => {
      const [fraunces, unifraktur, logo] = await Promise.all([
        readFile(join(process.cwd(), "assets", "Fraunces-SemiBold.ttf")),
        readFile(join(process.cwd(), "assets", "UnifrakturMaguntia.ttf")),
        readFile(join(process.cwd(), "public", "ecell-logo.png")),
      ]);
      return {
        fraunces,
        unifraktur,
        logoDataUri: `data:image/png;base64,${logo.toString("base64")}`,
      };
    })().catch((error) => {
      // Don't cache a rejected promise — a transient read failure would
      // otherwise poison every later request on this instance.
      assetsPromise = null;
      throw error;
    });
  }
  return assetsPromise;
}

export function ogFonts(fraunces: Buffer, unifraktur: Buffer) {
  return [
    { name: "Fraunces", data: fraunces, style: "normal" as const, weight: 600 as const },
    { name: "Unifraktur", data: unifraktur, style: "normal" as const, weight: 400 as const },
  ];
}

/**
 * Satori has no reliable line-clamping, so long headlines are trimmed here
 * instead. The limit is tuned to three lines at the font size below.
 */
export function clampHeadline(text: string, max = 96): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/**
 * The card itself: masthead rule, blackletter wordmark, a kicker line, the
 * headline, and a cobalt-accented footer. Shared so the site-wide card and the
 * per-story card can never drift apart visually.
 */
export function OgCard({
  kicker,
  headline,
  logoDataUri,
}: {
  kicker: string;
  headline: string;
  logoDataUri: string;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: PAPER,
        padding: "56px 64px 48px",
        borderTop: `12px solid ${COBALT}`,
      }}
    >
      {/* Masthead row */}
      <div style={{ display: "flex", alignItems: "center", width: "100%" }}>
        <img src={logoDataUri} width={56} height={56} alt="" />
        <div
          style={{
            display: "flex",
            fontFamily: "Unifraktur",
            fontSize: 52,
            color: INK,
            marginLeft: 20,
          }}
        >
          E-Cell Gazette
        </div>
      </div>

      <div
        style={{
          display: "flex",
          width: "100%",
          height: 3,
          backgroundColor: INK,
          marginTop: 24,
        }}
      />

      {/* Headline block, pushed to fill the middle */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          justifyContent: "center",
          paddingTop: 28,
          paddingBottom: 28,
        }}
      >
        <div
          style={{
            display: "flex",
            fontFamily: "Fraunces",
            fontSize: 22,
            letterSpacing: 3,
            color: COBALT,
            marginBottom: 22,
          }}
        >
          {kicker.toUpperCase()}
        </div>
        <div
          style={{
            display: "flex",
            fontFamily: "Fraunces",
            fontSize: 62,
            lineHeight: 1.15,
            color: INK,
          }}
        >
          {headline}
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: "flex", alignItems: "center", width: "100%" }}>
        <div style={{ display: "flex", width: 44, height: 6, backgroundColor: COBALT }} />
        <div
          style={{
            display: "flex",
            fontFamily: "Fraunces",
            fontSize: 20,
            letterSpacing: 2,
            color: INK_60,
            marginLeft: 18,
          }}
        >
          SHIV NADAR UNIVERSITY · ENTREPRENEURSHIP CELL
        </div>
      </div>
    </div>
  );
}
