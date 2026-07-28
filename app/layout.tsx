import type { Metadata } from "next";
import Script from "next/script";
import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { fraunces, sourceSerif, inter, unifraktur } from "@/app/fonts";
import { SavedProvider } from "@/components/SavedProvider";
import { BackToTop } from "@/components/BackToTop";
import { FloatingLinkedInButton } from "@/components/FloatingLinkedInButton";
import { FeedbackPrompt } from "@/components/FeedbackPrompt";
import "./globals.css";

/**
 * Absolute base for every relative URL in metadata (og:image, canonical links).
 * Social crawlers reject relative image paths, so without this the generated
 * Open Graph cards would be advertised at a URL they can't resolve.
 * VERCEL_PROJECT_PRODUCTION_URL is injected by Vercel; the override lets a
 * custom domain win, and localhost keeps dev warning-free.
 */
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "E-Cell News — Shiv Nadar University",
  description:
    "Startup news, funding rounds, and ecosystem updates — curated by the Shiv Nadar University Entrepreneurship Cell.",
  openGraph: {
    type: "website",
    siteName: "E-Cell Gazette",
    title: "E-Cell News — Shiv Nadar University",
    description:
      "Startup news, funding rounds, and ecosystem updates — curated by the Shiv Nadar University Entrepreneurship Cell.",
  },
  twitter: { card: "summary_large_image" },
};

/**
 * Applies the saved (or system-preferred) theme before React hydrates, so a
 * dark-mode visitor never sees a white flash. Runs inline as the first thing
 * in <body>.
 */
// NB: the `try` block must be closed before `catch`. It wasn't, which made this
// whole string a SyntaxError — so it never ran, and the saved theme was never
// reapplied on load. Dark mode worked until you refreshed, then silently reset
// to light (and the white-flash this exists to prevent happened every time).
const themeInitScript = `(function(){try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark")}}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // ClerkProvider makes auth state available to every client component
    // (useUser, <UserButton/>, etc.) and every server call to auth().
    <ClerkProvider>
      {/* suppressHydrationWarning: some browser extensions inject attributes
          onto <html>/<body> before React hydrates (e.g. data-* channel ids).
          That's outside our control and harmless, so we tell React not to warn
          about attribute mismatches on these two elements. */}
      <html lang="en" suppressHydrationWarning>
        <body
          suppressHydrationWarning
          className={`${fraunces.variable} ${sourceSerif.variable} ${inter.variable} ${unifraktur.variable} min-h-screen font-sans antialiased`}
        >
          <Script id="theme-init" strategy="beforeInteractive">
            {themeInitScript}
          </Script>
          <SavedProvider>
            {children}
            <BackToTop />
            <FloatingLinkedInButton />
            {/* Schedules itself for a random moment mid-visit; renders nothing
                until then, and nothing at all on admin/auth routes or for
                readers who have already answered. */}
            <FeedbackPrompt />
            <Analytics />
            <SpeedInsights />
          </SavedProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
