import { ImageResponse } from "next/og";
import {
  OG_SIZE,
  OG_CONTENT_TYPE,
  OgCard,
  loadOgAssets,
  ogFonts,
} from "@/lib/og";

export const runtime = "nodejs";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "E-Cell Gazette — startup news from Shiv Nadar University";

/**
 * The site-wide preview card. Applies to the home page and, by inheritance,
 * to any route that doesn't define its own opengraph-image — so /blog,
 * /submit and friends stop sharing as a bare link too.
 *
 * Static on purpose: no database read, so this renders once at build time and
 * is served as a plain file thereafter.
 */
export default async function Image() {
  const assets = await loadOgAssets();

  return new ImageResponse(
    (
      <OgCard
        kicker="Shiv Nadar University"
        // Kept free of hyphenated words: Satori breaks lines at hyphens, and
        // "E-Cell" was splitting across two lines as "E-" / "Cell".
        headline="Startup news, funding rounds, and ecosystem updates."
        logoDataUri={assets.logoDataUri}
      />
    ),
    { ...size, fonts: ogFonts(assets.fraunces, assets.unifraktur) },
  );
}
