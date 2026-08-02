# E-Cell Gazette — Shiv Nadar University

A startup-news aggregator and publisher portal for the **Shiv Nadar University Entrepreneurship Cell**. 

It pulls stories from startup RSS feeds and official E-Cell LinkedIn updates on schedules, stores them in a [Turso](https://turso.tech) (libSQL) database, and serves them through a fluid, premium glassmorphic Next.js interface. Readers can search and filter stories, personalize the feed to their chosen topics, get those topics as a weekly email digest, bookmark posts, and submit original articles with banner images — while admins manage content and monitor feed health and site feedback via a central moderation dashboard.

---

## Tech Stack

* **Next.js 16 (App Router)** — Full-stack framework using server actions, dynamic API routes, and standard Node.js runtimes.
* **Tailwind CSS v4** — Modern CSS utility framework with custom design tokens for a "Fluent" layout.
* **Framer Motion** — Smooth page and component-level micro-interactions (filter pill animations, card staggers, loading screen).
* **Clerk Auth** — User authentication, sign-in/up routes, and metadata-based role management (e.g., `"role": "admin"`).
* **Vercel Blob** — Media store for user submission cover images.
* **Turso / libSQL** (`@libsql/client`) — Serverless SQLite database with self-healing, non-destructive schema migrations.
* **rss-parser** — Parsing engine for tech and business news feeds.
* **GitHub Actions** — The real freshness driver for both the RSS/LinkedIn ingest and the weekly digest send; Vercel Cron (Hobby plan) only supports once-a-day schedules, so it's kept as a daily backstop instead (see *Deployment & Cron Jobs*).
* **Resend** — Sends the opt-in weekly email digest of a reader's chosen topics.

---

## How It Works

```
RSS & LinkedIn Feeds ──(cron/fetch-*)────> Cron Routes ──> lib/ingest ──────> Turso DB
                                                                                  │
Browser ────────(auth/bookmarks/topics)──> Pages & APIs ──> lib/auth & lib/db ───┤
                                                                                  │
Weekly digest cron ──(lib/digest + lib/ranking)──> Resend ──> subscribers' inboxes
```

1. **Ingestion Pipelines:** Scheduled fetchers crawl standard startup RSS sources and official E-Cell LinkedIn updates. They filter relevance, auto-categorize (AI, Funding, Web3, General, …), extract media attachments, and upsert them to Turso.
2. **User Profiles & Bookmarks:** Signed-in users can bookmark any article. Their custom saves are linked to their Clerk IDs and queried efficiently.
3. **Personalized "For You" Feed:** Signed-in readers pick topics they care about; the feed re-ranks (never filters) around a recency + topic-match + engagement score (`lib/ranking.ts`), so a reader's topics surface first without ever hiding other news.
4. **Weekly Email Digest:** Readers can opt in to a weekly email of *new* stories in just their chosen topics (`lib/digest.ts`, sent via Resend). If nothing matched that week, no email sends — see *Deployment & Cron Jobs*.
5. **Community Submissions:** Signed-in users can write and upload community stories. They submit details along with a banner image (stored in Vercel Blob) and a required 1-10 website experience rating.
6. **Moderation Queue:** User-submitted posts start as `PENDING`. Admins review posts via the admin dashboard to mark them `APPROVED` (moving them to the public feeds) or `REJECTED`.
7. **Dashboard Analytics:** The admin dashboard aggregates site feedback (both the mandatory submission rating and a randomly-triggered on-site review prompt) into an average score and a scrollable comment feed, plus feed-health stats (last ingest run, per-feed errors).

---

## Project Structure

```
app/
  layout.tsx              Root layout, metadata setup, theme init script, global providers
  page.tsx                Home page — server component, reads Turso directly, statically
                           cached (revalidate: 300s), renders <HomeFeed>
  fonts.ts                Font setup (Fraunces, Source Serif 4, Inter)
  globals.css             Design tokens (light + dark) and shared component classes
  admin/
    page.tsx              Moderation + Feed Health + feedback dashboard (Admin only)
  blog/
    page.tsx              Permanent archive for all internal posts and E-Cell updates
  saved/
    page.tsx              Signed-in user's bookmarked stories view
  sign-in/ & sign-up/     Clerk modular custom authentication endpoints
  story/
    [slug]/page.tsx              Permalink viewer for user-written stories, per-story OG metadata
    [slug]/opengraph-image.tsx   Dynamic per-story social share card
  opengraph-image.tsx     Site-wide static social share card
  api/
    admin/
      feedback/route.ts   Aggregated feedback analytics (submissions + review pop-up)
      linkedin/route.ts   Curate which LinkedIn posts show in the widget
      moderate/route.ts   Approve/reject/restore submitted articles
      posts/route.ts      Admin-created posts, listing, and soft-delete
    blog/route.ts         Returns approved E-Cell news items
    cron/
      fetch-news/route.ts      RSS ingestion — see Deployment & Cron Jobs
      fetch-linkedin/route.ts  LinkedIn ingestion — see Deployment & Cron Jobs
      send-digest/route.ts     Sends the weekly email digest — see Deployment & Cron Jobs
    digest/
      unsubscribe/route.ts     One-click, no-login unsubscribe link used in digest emails
    feedback/route.ts     Records ratings/feature requests from the on-site review pop-up
    linkedin-feed/route.ts    Public read of the curated LinkedIn widget feed
    news/route.ts         Public cached feed of approved articles
    submit/route.ts       Saves community submissions and their mandatory rating
    user/
      digest/route.ts     Subscribe/unsubscribe the signed-in reader to the weekly digest
      interests/route.ts  Get/set the signed-in reader's For You topics
      save-post/route.ts  Toggles bookmarks on and off for articles

components/
  AdminDashboard.tsx        Moderation controls, Feed Health, feedback, submissions list
  ArrowIcon.tsx             SVG helper for UI navigations
  BookmarkButton.tsx        Tap action for saving posts; opens sign-in when signed out
  CarouselNav.tsx           Shared prev/next + dash indicators for the dark info panels
  DidYouKnow.tsx            Rotating carousel widget pulling startup facts from a public CSV
  DigestSubscribeToggle.tsx "Email me these topics weekly" toggle under the settled topic list
  ECellLogo.tsx             Renders SNU E-Cell branding elements
  EmptyState.tsx            Illustrated fallback panel when lists are empty
  FeaturedTextPanel.tsx     Main highlighted banner story card layout (Editor's Picks)
  FeedbackPrompt.tsx        Randomly-triggered "how are we doing?" review pop-up
  FeedError.tsx             Retry-able error state for the home feed
  FeedLayout.tsx            Responsive grid container for staggered article components
  FeedSkeleton.tsx          Loading placeholder mirroring FeedLayout's structure
  FloatingLinkedInButton.tsx  Persistent side-tab opening the LinkedIn posts modal
  Footer.tsx                Site footer
  GlassHeader.tsx           Sticky navigation bar, category chips, search, meta controls
  HomeFeed.tsx              Client half of the home page — search, active tab, For You state
  InterestPicker.tsx        Topic chooser for the For You tab
  LatestLinkedInPost.tsx    "Latest from E-Cell" sidebar card
  LinkedInPostCard.tsx      One LinkedIn post rendered as first-party DOM (sidebar + modal)
  NewsCard.tsx              Image-based article card with custom hover reactions
  PageHeader.tsx            Consistent header block for secondary pages
  SavedProvider.tsx         React Context tracking local saved states
  SubmitForm.tsx            Form component with file inputs and slider ratings
  TextNewsCard.tsx          Image-free grid line item for news rows
  ThemeToggle.tsx           Swapper for light and dark classes
  UserNav.tsx               Auth indicator, Blog/Submit/Saved/Admin links
  WelcomeBanner.tsx         Dismissible value-prop strip for signed-out visitors

lib/
  auth.ts                 Clerk authorization helpers and server-side admin role guards
  cron-auth.ts            Shared bearer-token guard for /api/cron/* — fails closed if unset
  db.ts                   Turso client, schema migrations, and every SQL query
  digest.ts               Weekly digest content selection + HTML/text email templates
  highlight.ts            "E-Cell Highlight" 2-day featured-post window logic
  ingest.ts               Relevance filters, category mapping, RSS parser handlers
  linkedin.ts             Provider-based fetch for the fetch-linkedin cron (see file header)
  linkedin-embed.ts       Curated LinkedIn widget post data — admin-managed, not scraped
  mailer.ts               Resend wrapper; no-ops cleanly if RESEND_API_KEY is unset
  ranking.ts              For You / digest scoring: recency + topic match + engagement
  site-url.ts             This deployment's absolute origin (OG images, digest email links)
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

# API Authorization — required in production; cron routes fail closed (503)
# without it, not open. Generate with: openssl rand -hex 32
CRON_SECRET=your-random-secret

# This deployment's absolute origin (optional — Vercel injects
# VERCEL_PROJECT_PRODUCTION_URL automatically). Needed for OG image metadata
# and digest email links to resolve correctly.
NEXT_PUBLIC_SITE_URL=

# Clerk Authentication Keys
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

# Vercel Blob Store (Optional for uploads)
BLOB_READ_WRITE_TOKEN=your-blob-token

# LinkedIn Aggregator API (Optional — only used by the fetch-linkedin cron;
# which posts show in the widget is curated separately via the admin panel)
LINKEDIN_API_URL=your-api-url
LINKEDIN_API_KEY=your-api-key
LINKEDIN_ORG_ID=your-organization-id

# Weekly email digest (Optional — sign up at resend.com). Left unset, the
# digest cron no-ops cleanly instead of failing.
RESEND_API_KEY=your-resend-api-key
RESEND_FROM=E-Cell Gazette <digest@yourdomain.com>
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

# Weekly Digest Send (Requires RESEND_API_KEY; otherwise no-ops harmlessly)
curl http://localhost:3000/api/cron/send-digest
```
*(If you set a `CRON_SECRET`, supply it in the header: `-H "Authorization: Bearer $CRON_SECRET"` — localhost is exempt when it's unset, so this works unauthenticated in dev.)*

---

## Deployment & Cron Jobs

When hosting on **Vercel**:
1. Add environment variables in **Project Settings → Environment Variables**.
2. `CRON_SECRET` is **required** in production — the cron routes fail *closed*
   (HTTP 503) if it's unset, not open. Set the same value in Vercel and as a
   GitHub Actions repository secret (see below); they must match exactly.

### Vercel Cron is a backstop, not the freshness driver

Vercel's **Hobby plan caps cron at once per day** (`vercel.json` keeps a daily
`fetch-news` + `fetch-linkedin` run as a floor). Real freshness — and the
entire weekly digest — comes from **GitHub Actions** instead, which is free
and has no such ceiling:

| Workflow | Schedule | Hits |
|---|---|---|
| `.github/workflows/refresh-feed.yml` | every 3 hours | `/api/cron/fetch-news` |
| `.github/workflows/weekly-digest.yml` | Mondays, 09:00 UTC | `/api/cron/send-digest` |

Both need two **repository secrets** (Settings → Secrets and variables →
Actions):
- `SITE_URL` — the production origin, no trailing slash
- `CRON_SECRET` — must equal the Vercel env var of the same name

Both treat HTTP `502` as a successful run — that means "some items failed,
others succeeded," which is normal for RSS feeds and multi-recipient sends;
per-item detail lives in the admin dashboard's Feed Health panel or the cron
route's JSON response, not in the workflow's pass/fail status. Use each
workflow's **"Run workflow"** button to trigger it by hand.

The weekly digest additionally needs `RESEND_API_KEY` (and `RESEND_FROM`) set
in Vercel to actually send anything — without it, `send-digest` still runs
cleanly, it just no-ops (see `lib/mailer.ts`).

