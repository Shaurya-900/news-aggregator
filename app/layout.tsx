import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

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
const themeInitScript = `(function(){try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark")}}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: some browser extensions inject attributes onto
    // <html>/<body> before React hydrates (e.g. data-* channel ids). That's
    // outside our control and harmless, so we tell React not to warn about
    // attribute mismatches on these two elements.
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body suppressHydrationWarning className="min-h-screen font-sans antialiased">
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        {children}
      </body>
    </html>
  );
}
