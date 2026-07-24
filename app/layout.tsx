import type { Metadata } from "next";
import Script from "next/script";
import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { fraunces, sourceSerif, inter, unifraktur } from "@/app/fonts";
import { SavedProvider } from "@/components/SavedProvider";
import { BackToTop } from "@/components/BackToTop";
import { FloatingLinkedInButton } from "@/components/FloatingLinkedInButton";
import { LoadingProvider } from "@/components/LoadingProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "E-Cell News — Shiv Nadar University",
  description:
    "Startup news, funding rounds, and ecosystem updates — curated by the Shiv Nadar University Entrepreneurship Cell.",
};

/**
 * Applies the saved (or system-preferred) theme before React hydrates, so a
 * dark-mode visitor never sees a white flash. Runs inline as the first thing
 * in <body>.
 */
const themeInitScript = `(function(){try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark")}catch(e){}})()`;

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
          <LoadingProvider>
            <SavedProvider>
              {children}
              <BackToTop />
              <FloatingLinkedInButton />
              <Analytics />
              <SpeedInsights />
            </SavedProvider>
          </LoadingProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
