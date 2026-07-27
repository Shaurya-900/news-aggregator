import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pin the workspace root to this project. There's an unrelated
  // package-lock.json in the home directory, and without this Turbopack
  // mis-infers the root from it.
  turbopack: {
    root: fileURLToPath(new URL(".", import.meta.url)),
  },
  // The news feed renders remote thumbnails with a plain <img> tag so that
  // arbitrary RSS image domains "just work" without per-domain allow-listing.
  // If you later switch NewsCard to next/image, add the source hosts here:
  //
  // images: {
  //   remotePatterns: [{ protocol: "https", hostname: "**" }],
  // },

  // The Open Graph card images read their font files and the logo off disk at
  // render time (see lib/og.tsx). Next's dependency tracing only follows
  // `import`s, so these binaries would be left out of the deployed function
  // bundle — the images would 500 in production while working fine locally.
  outputFileTracingIncludes: {
    "/opengraph-image": ["./assets/**", "./public/ecell-logo.png"],
    "/story/[slug]/opengraph-image": ["./assets/**", "./public/ecell-logo.png"],
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // Prevents the site from being embedded in a hostile <iframe> for
          // clickjacking (e.g. a fake "sign in" overlay over real buttons).
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // Stops browsers from MIME-sniffing a response into an unintended
          // (e.g. executable) content type.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Don't leak our full URL (which can include query strings) to
          // third-party sites when a link is clicked.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
