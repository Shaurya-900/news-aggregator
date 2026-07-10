# E-Cell Gazette — Shiv Nadar University

A startup-news aggregator and publisher portal for the **Shiv Nadar University Entrepreneurship Cell**. 

It pulls stories from startup RSS feeds and official E-Cell LinkedIn updates on schedules, stores them in a [Turso](https://turso.tech) (libSQL) database, and serves them through a fluid, premium glassmorphic Next.js interface. Users can search and filter stories, bookmark posts, and submit original articles with banner images, while admins manage content and view website feedback via a central moderation dashboard.

---

## Tech Stack

* **Next.js 16 (App Router)** — Full-stack framework using server actions, dynamic API routes, and standard Node.js runtimes.
* **Tailwind CSS v4** — Modern CSS utility framework with custom design tokens for a "Fluent" layout.
* **Framer Motion** — Smooth page and component-level micro-interactions (filter pill animations, card staggers, loading screen).
* **Clerk Auth** — User authentication, sign-in/up routes, and metadata-based role management (e.g., `"role": "admin"`).
* **Vercel Blob** — Media store for user submission cover images.
* **Turso / libSQL** (`@libsql/client`) — Serverless SQLite database with self-healing, non-destructive schema migrations.
* **rss-parser** — Parsing engine for tech and business news feeds.
* **Vercel Cron** — Automated cron schedules to keep the news and LinkedIn feeds fresh.

---

## How It Works

```
RSS & LinkedIn Feeds ──(cron/fetch-*)──> Cron Routes ──> lib/ingest & lib/linkedin ──> Turso DB
                                                                                          │
Browser ───────────────(auth/bookmarks)──> Pages & APIs ──> lib/auth & lib/db ────────────┘
```

1. **Ingestion Pipelines:** Scheduled fetchers crawl standard startup RSS sources and official E-Cell LinkedIn updates (via RapidAPI/provider wrappers). They filter relevance, auto-categorize (AI, Funding, Web3, General), extract media attachments, and upsert them to Turso.
2. **User Profiles & Bookmarks:** Signed-in users can bookmark any article. Their custom saves are linked to their Clerk IDs and queried efficiently.
3. **Community Submissions:** Signed-in users can write and upload community stories. They submit details along with a banner image (stored in Vercel Blob) and a required 1-10 website experience rating.
4. **Moderation Queue:** User-submitted posts start as `PENDING`. Admins review posts via the admin dashboard to mark them `APPROVED` (moving them to the public feeds) or `REJECTED`.
5. **Dashboard Analytics:** Aggregated analytics showcase the overall site experience score (1-10 average) alongside a live scrollable feed of user comments.

---

## Project Structure

```
app/
  layout.tsx              Root layout, metadata setup, and global theme provider
  page.tsx                Home page client feed, categories carousel, search, and loading screens
  fonts.ts                Setup for Outfit and Inter typography
  globals.css             Tailwind v4 layout rules and royal-blue theme variables
  admin/
    page.tsx              Moderation queue and feedback dashboard container (Admin only)
  blog/
    page.tsx              Permanent archive for all internal posts and E-Cell updates
  saved/
    page.tsx              Signed-in user's bookmarked stories view
  sign-in/ & sign-up/     Clerk modular custom authentication endpoints
  story/
    [slug]/page.tsx       Permalink details viewer for user-written stories
  submit/
    page.tsx              Form handler page for community story creation
  api/
    admin/
      feedback/route.ts   Retrieves aggregated user ratings and comments
      moderate/route.ts   Handles POST requests to approve/reject/restore articles
      posts/route.ts      Handles admin-created posts and deletion requests
    blog/route.ts         Returns approved E-Cell news items
    cron/
      fetch-news/route.ts      Cron pipeline trigger for RSS news ingestion
      fetch-linkedin/route.ts  Cron pipeline trigger for LinkedIn updates ingestion
    news/route.ts         Public cached feed of approved articles
    submit/route.ts       Saves community submissions and rating feedback
    user/
      save-post/route.ts  Toggles bookmarks on and off for articles

components/
  AdminDashboard.tsx      Moderation controls, statistics, and submissions list
  ArrowIcon.tsx           SVG helper for UI navigations
  BookmarkButton.tsx      Tap action for saving posts to user bookmarks
  DidYouKnow.tsx          Rotating carousel widget pulling startup facts from a public CSV
  ECellLogo.tsx           Renders SNU E-Cell branding elements
  EmptyState.tsx          Illustrated fallback panel when lists are empty
  FeaturedTextPanel.tsx   Main highlighted banner story card layout
  FeedLayout.tsx          Responsive grid container for staggered article components
  GlassHeader.tsx         Sticky navigation bar with expanding searches and meta controls
  LoadingScreen.tsx       Pulsating splash loader
  NewsCard.tsx            Image-based article card with custom hover reactions
  PageHeader.tsx          Consistent header block for secondary pages
  SavedProvider.tsx       React Context tracking local saved states
  SubmitForm.tsx          Form component with file inputs and slider ratings
  TextNewsCard.tsx        Image-free grid line item for news rows
  ThemeToggle.tsx         Swapper for light and dark classes
  UserNav.tsx             Authentication indicator and profile menu actions

lib/
  auth.ts                 Clerk authorization helpers and server-side admin role guards
  db.ts                   Turso client initialization, schema migrations, and SQL queries
  ingest.ts               Relevance filters, category mapping, and RSS parser handlers
  linkedin.ts             Normalizer and aggregator for official E-Cell LinkedIn pages
  types.ts                Common interface objects and configuration enums
```

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env.local` and populate the keys:
```env
# Database Credentials
TURSO_URL=libsql://your-database.turso.io
TURSO_AUTH_TOKEN=your-auth-token

# API Authorization
CRON_SECRET=your-random-secret  # Generate using: openssl rand -hex 32

# Clerk Authentication Keys
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

# Vercel Blob Store (Optional for uploads)
BLOB_READ_WRITE_TOKEN=your-blob-token

# LinkedIn Aggregator API (Optional)
LINKEDIN_API_URL=your-api-url
LINKEDIN_API_KEY=your-api-key
LINKEDIN_ORG_ID=your-organization-id
```

### 3. Run Locally
```bash
npm run dev
```

### 4. Populate Database Feed
The feed starts empty. Trigger cron runs manually by requesting these endpoints locally:
```bash
# RSS Feeds Ingestion
curl http://localhost:3000/api/cron/fetch-news

# LinkedIn Posts Ingestion (Requires environment setup)
curl http://localhost:3000/api/cron/fetch-linkedin
```
*(If you set a `CRON_SECRET`, supply it in the header: `-H "Authorization: Bearer $CRON_SECRET"`)*

---

## Deployment & Cron Jobs

When hosting on **Vercel**:
1. Add environment variables in **Project Settings → Environment Variables**.
2. Vercel Cron automatically picks up the schedule in `vercel.json` and runs target tasks.
3. Keep `CRON_SECRET` configured in production to restrict unauthorized cron execution (if left unset, the cron endpoints remain publicly callable).

