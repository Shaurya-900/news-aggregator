import { createClient, type Client } from "@libsql/client";
import type {
  Article,
  ArticleStatus,
  Category,
  SourceType,
} from "./types";

/**
 * Turso (libSQL) client — a lazily-created singleton.
 *
 * Uses a direct remote connection (not the embedded replica) because the app
 * runs on Vercel serverless functions, where the filesystem is read-only and
 * not shared across invocations.
 */
let client: Client | null = null;

export function getTurso(): Client {
  if (client) return client;

  const url = process.env.TURSO_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url) {
    throw new Error("TURSO_URL is not set. Add it to your environment.");
  }

  client = createClient({ url, authToken });
  return client;
}

/**
 * Bring the `articles` table up to the schema this app expects.
 *
 * Non-destructive and idempotent: creates the table on a fresh database, and
 * on a pre-existing one (e.g. the earlier prototype's table) introspects the
 * columns and ALTERs in anything missing. A unique index on `url` backs the
 * `ON CONFLICT(url)` upsert in insertArticle.
 */
// Memoised so the migration runs at most once per serverless instance. Read
// paths (getArticles, saved lookups) await this so a pre-existing database that
// predates the v3 columns/tables gets migrated before the first query — without
// paying the PRAGMA + ALTER cost on every request.
let schemaReady: Promise<void> | null = null;
export function ensureSchemaOnce(): Promise<void> {
  if (!schemaReady) {
    schemaReady = ensureSchema().catch((error) => {
      // Reset on failure so a later call can retry instead of caching the reject.
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}

export async function ensureSchema(): Promise<void> {
  const turso = getTurso();

  await turso.execute(
    `CREATE TABLE IF NOT EXISTS articles (
        id             INTEGER PRIMARY KEY AUTOINCREMENT,
        title          TEXT NOT NULL,
        summary        TEXT,
        source         TEXT,
        url            TEXT NOT NULL UNIQUE,
        published_date TEXT,
        category       TEXT NOT NULL DEFAULT 'General',
        categories     TEXT,
        image_url      TEXT,
        source_type    TEXT NOT NULL DEFAULT 'rss',
        status         TEXT NOT NULL DEFAULT 'APPROVED',
        submitted_by   TEXT,
        is_highlight   INTEGER NOT NULL DEFAULT 0,
        highlight_at   TEXT,
        created_at     TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
  );

  // Add columns the table may predate (ALTER TABLE ADD COLUMN is a no-op-safe
  // migration; SQLite has no "ADD COLUMN IF NOT EXISTS", so we check first).
  const { rows } = await turso.execute("PRAGMA table_info(articles)");
  const existingColumns = new Set(rows.map((r) => String(r.name)));

  const columnMigrations: Record<string, string> = {
    image_url: "ALTER TABLE articles ADD COLUMN image_url TEXT",
    summary: "ALTER TABLE articles ADD COLUMN summary TEXT",
    category:
      "ALTER TABLE articles ADD COLUMN category TEXT NOT NULL DEFAULT 'General'",
    categories: "ALTER TABLE articles ADD COLUMN categories TEXT",
    source: "ALTER TABLE articles ADD COLUMN source TEXT",
    published_date: "ALTER TABLE articles ADD COLUMN published_date TEXT",
    // v3 columns. Existing rows (all RSS-ingested) correctly inherit the
    // defaults: source_type='rss', status='APPROVED', so the live feed is
    // unchanged after this migration runs.
    source_type:
      "ALTER TABLE articles ADD COLUMN source_type TEXT NOT NULL DEFAULT 'rss'",
    status:
      "ALTER TABLE articles ADD COLUMN status TEXT NOT NULL DEFAULT 'APPROVED'",
    submitted_by: "ALTER TABLE articles ADD COLUMN submitted_by TEXT",
    // Highlights (Step 3): is_highlight marks E-Cell/LinkedIn posts; highlight_at
    // stamps when it became a highlight, so the feed can expire it after 2 days.
    is_highlight:
      "ALTER TABLE articles ADD COLUMN is_highlight INTEGER NOT NULL DEFAULT 0",
    highlight_at: "ALTER TABLE articles ADD COLUMN highlight_at TEXT",
    created_at:
      "ALTER TABLE articles ADD COLUMN created_at TEXT DEFAULT (datetime('now'))",
  };

  for (const [column, sql] of Object.entries(columnMigrations)) {
    if (!existingColumns.has(column)) {
      await turso.execute(sql);
    }
  }

  // Migrate old category data using SQLite native JSON array functions
  await turso.execute(
    `UPDATE articles 
     SET categories = json_array(COALESCE(category, 'General')) 
     WHERE categories IS NULL OR categories = ''`
  );

  // ── Feature 1: saved posts ────────────────────────────────────────────────
  // Many-to-many join between Clerk users (user_id is Clerk's string user id —
  // Clerk owns the profile, so we don't mirror a users table) and articles.
  // The composite primary key makes a save idempotent and lets us toggle it.
  await turso.execute(
    `CREATE TABLE IF NOT EXISTS saved_posts (
        user_id    TEXT NOT NULL,
        article_id INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (user_id, article_id)
      )`,
  );
  await turso.execute(
    "CREATE INDEX IF NOT EXISTS idx_saved_user ON saved_posts (user_id, created_at DESC)",
  );
  // The reverse direction: "how many people saved article X". Backs the
  // engagement term in For You ranking, which counts saves per article across
  // all users — the existing (user_id, ...) index can't answer that.
  await turso.execute(
    "CREATE INDEX IF NOT EXISTS idx_saved_article ON saved_posts (article_id)",
  );

  // ── For You: per-user topic interests ─────────────────────────────────────
  // One row per (Clerk user, category) the reader has opted into. Clerk owns
  // the profile, so as with saved_posts we store only the user id. The
  // composite primary key makes "set my interests" idempotent.
  await turso.execute(
    `CREATE TABLE IF NOT EXISTS user_interests (
        user_id    TEXT NOT NULL,
        category   TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (user_id, category)
      )`,
  );

  // ── Weekly email digest subscriptions ──────────────────────────────────────
  // One row per subscribed reader. The email is copied from Clerk at
  // subscribe-time rather than looked up fresh at send-time, so a weekly cron
  // sending to hundreds of readers doesn't need one Clerk API call per
  // recipient — the tradeoff is that the address goes stale if they change
  // their Clerk email without resubscribing, which is an acceptable cost here.
  // unsubscribe_token is the capability the footer link in every email uses to
  // remove a subscription with no sign-in required — clicking a link in an
  // inbox should never demand a login.
  await turso.execute(
    `CREATE TABLE IF NOT EXISTS digest_subscriptions (
        user_id           TEXT PRIMARY KEY,
        email             TEXT NOT NULL,
        unsubscribe_token TEXT NOT NULL UNIQUE,
        created_at        TEXT NOT NULL DEFAULT (datetime('now')),
        last_sent_at      TEXT
      )`,
  );
  await turso.execute(
    "CREATE INDEX IF NOT EXISTS idx_digest_token ON digest_subscriptions (unsubscribe_token)",
  );

  // ── Feature 3: mandatory website feedback ─────────────────────────────────
  // Every user submission carries one required feedback message. article_id
  // links it to the submitted article (nullable so standalone feedback is
  // possible later).
  await turso.execute(
    `CREATE TABLE IF NOT EXISTS feedback (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id    TEXT,
        article_id INTEGER,
        rating     INTEGER,
        message    TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
  );

  // `rating` (the 1–10 slider score) was added after `feedback` first shipped,
  // so backfill the column on databases that predate it. Nullable: older text-
  // only feedback rows simply have no score and are skipped in the average.
  const feedbackInfo = await turso.execute("PRAGMA table_info(feedback)");
  const feedbackColumns = new Set(feedbackInfo.rows.map((r) => String(r.name)));
  if (!feedbackColumns.has("rating")) {
    await turso.execute("ALTER TABLE feedback ADD COLUMN rating INTEGER");
  }

  // Where the feedback came from: "submission" (the mandatory note attached to
  // a user-written article) or "prompt" (the review pop-up that appears while
  // reading). Both belong in the same analytics, but an unsolicited feature
  // request and a required form field are different signals, so the admin
  // panel labels them. Existing rows all predate the pop-up, so defaulting
  // them to "submission" is accurate rather than merely convenient.
  if (!feedbackColumns.has("source")) {
    await turso.execute(
      "ALTER TABLE feedback ADD COLUMN source TEXT NOT NULL DEFAULT 'submission'",
    );
  }

  // ── Curated LinkedIn feed ─────────────────────────────────────────────────
  // The posts shown in the "E-Cell on LinkedIn" modal and sidebar card.
  //
  // Why a curated list rather than a scrape: LinkedIn answers HTTP 999 to any
  // unauthenticated request for a profile or company page (verified against
  // /in/, /recent-activity/, /school/ and /company/), and it blocks on IP and
  // TLS fingerprint, so a Vercel function has no chance. Their *embed*
  // endpoint, by contrast, serves a known post's full content happily. So we
  // store the URNs an admin curates and hydrate each one through the embed
  // endpoint at read time — see lib/linkedin-embed.ts.
  //
  // `urn` is the canonical id and the dedupe key. `position` lets an admin pin
  // ordering; ties fall back to newest-added.
  await turso.execute(
    `CREATE TABLE IF NOT EXISTS linkedin_posts (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        urn        TEXT NOT NULL UNIQUE,
        note       TEXT,
        position   INTEGER NOT NULL DEFAULT 0,
        added_by   TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
  );
  await turso.execute(
    "CREATE INDEX IF NOT EXISTS idx_linkedin_order ON linkedin_posts (position ASC, created_at DESC)",
  );

  // ── Ingest run log ────────────────────────────────────────────────────────
  // One row per cron ingest. ingestFeeds() has always returned a per-feed
  // error report and the route has always thrown it away into an HTTP response
  // nobody reads — so a feed could 403 for weeks with no visible symptom
  // beyond the feed quietly going stale. Persisting it makes that observable
  // from the admin dashboard.
  await turso.execute(
    `CREATE TABLE IF NOT EXISTS ingest_runs (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        source           TEXT NOT NULL,
        ok               INTEGER NOT NULL,
        feeds_processed  INTEGER NOT NULL DEFAULT 0,
        items_seen       INTEGER NOT NULL DEFAULT 0,
        inserted         INTEGER NOT NULL DEFAULT 0,
        skipped_existing INTEGER NOT NULL DEFAULT 0,
        errors           TEXT,
        duration_ms      INTEGER NOT NULL DEFAULT 0,
        created_at       TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
  );
  await turso.execute(
    "CREATE INDEX IF NOT EXISTS idx_ingest_runs_time ON ingest_runs (created_at DESC)",
  );

  // Ensure the upsert target and the ordering index exist. The unique index is
  // best-effort — it only fails if the table already holds duplicate URLs.
  try {
    await turso.execute(
      "CREATE UNIQUE INDEX IF NOT EXISTS idx_articles_url ON articles (url)",
    );
  } catch (error) {
    console.warn(
      "Could not create unique index on articles.url:",
      error instanceof Error ? error.message : error,
    );
  }
  await turso.execute(
    "CREATE INDEX IF NOT EXISTS idx_articles_published ON articles (published_date DESC)",
  );

  // Indexes matching how the app actually queries this table. `articles` only
  // grows (the RSS cron adds hundreds of rows a day and nothing prunes), and
  // every read below was previously answered by a full table scan plus a sort.
  //
  // Composite column order is "filter first, then sort": SQLite can only use
  // the index for ORDER BY if the equality-filtered columns precede the sort
  // column, so (status, published_date DESC) serves the feed query end to end
  // — seek to the APPROVED range, then walk it already in date order, with no
  // temp B-tree for the sort.
  await turso.execute(
    `CREATE INDEX IF NOT EXISTS idx_articles_status_published
       ON articles (status, published_date DESC)`,
  );
  // getArticles() with sourceTypes/excludeSourceTypes (the blog page, the
  // pending-submissions queue) filters on both columns.
  await turso.execute(
    `CREATE INDEX IF NOT EXISTS idx_articles_source_status
       ON articles (source_type, status)`,
  );
  // getAllArticles() — the admin master list — orders by created_at, not
  // published_date, so it gets no help from the indexes above.
  await turso.execute(
    `CREATE INDEX IF NOT EXISTS idx_articles_created
       ON articles (created_at DESC)`,
  );
}

export interface ArticleInput {
  title: string;
  summary: string;
  source: string;
  url: string;
  published_date: string;
  categories: Category[];
  image_url?: string | null;
  // Optional so the RSS pipeline can keep calling insertArticle unchanged; both
  // default to the "trusted, publicly visible" values below.
  source_type?: SourceType;
  status?: ArticleStatus;
  submitted_by?: string | null;
  // Highlight plumbing (Step 3). Defaults: not a highlight, no timestamp.
  is_highlight?: boolean;
  highlight_at?: string | null;
}

/**
 * Insert one article, ignoring duplicates by URL. Returns the new row's id, or
 * null if it already existed (URL conflict).
 */
export async function insertArticle(
  article: ArticleInput,
): Promise<number | null> {
  const turso = getTurso();
  const primaryCategory = article.categories?.[0] ?? "General";
  const categoriesJson = JSON.stringify(article.categories ?? ["General"]);

  const result = await turso.execute({
    sql: `INSERT INTO articles
            (title, summary, source, url, published_date, category, categories, image_url,
             source_type, status, submitted_by, is_highlight, highlight_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(url) DO NOTHING`,
    args: [
      article.title,
      article.summary,
      article.source,
      article.url,
      article.published_date,
      primaryCategory,
      categoriesJson,
      article.image_url ?? null,
      article.source_type ?? "rss",
      article.status ?? "APPROVED",
      article.submitted_by ?? null,
      article.is_highlight ? 1 : 0,
      article.highlight_at ?? null,
    ],
  });
  if (result.rowsAffected === 0) return null;
  return Number(result.lastInsertRowid);
}

// Column list shared by every article query so the shapes stay in sync. `id`
// uses the real primary key (not rowid) because saved_posts references it.
const ARTICLE_COLUMNS = `id, title, summary, source, url, published_date,
  category, categories, image_url, source_type, status, is_highlight, highlight_at`;

/**
 * How many readers have bookmarked each article — the engagement term in For
 * You ranking (see lib/ranking.ts).
 *
 * It's an aggregate across all users, never "did *I* save this", so it stays
 * safe to include in the statically cached home page. Backed by
 * idx_saved_article. Written as a correlated subquery rather than a JOIN +
 * GROUP BY so it composes with the existing WHERE/ORDER BY untouched; over the
 * ~60 rows this query returns, the cost is negligible.
 */
const SAVE_COUNT_COLUMN = `(SELECT COUNT(*) FROM saved_posts sp
     WHERE sp.article_id = articles.id) AS save_count`;

export interface GetArticlesOptions {
  limit?: number;
  /** Only rows with this moderation status. Defaults to "APPROVED". */
  status?: ArticleStatus;
  /** Restrict to these source types, e.g. ["linkedin"] for the blog page. */
  sourceTypes?: SourceType[];
  /** Exclude these source types, e.g. hide LinkedIn posts from the main feed. */
  excludeSourceTypes?: SourceType[];
}

/**
 * Fetch the most recent articles for the feed, newest first.
 * Self-heals on a fresh database: if the table doesn't exist yet (cron hasn't
 * run), it creates the schema and returns an empty list instead of throwing.
 */
export async function getArticles(
  options: GetArticlesOptions = {},
): Promise<Article[]> {
  const {
    limit = 60,
    status = "APPROVED",
    sourceTypes,
    excludeSourceTypes,
  } = options;
  const turso = getTurso();

  // Guarantee the v3 columns exist before selecting them (self-heals an older DB).
  await ensureSchemaOnce();

  const where: string[] = ["status = ?"];
  const args: (string | number)[] = [status];

  if (sourceTypes?.length) {
    where.push(`source_type IN (${sourceTypes.map(() => "?").join(", ")})`);
    args.push(...sourceTypes);
  }
  if (excludeSourceTypes?.length) {
    where.push(
      `source_type NOT IN (${excludeSourceTypes.map(() => "?").join(", ")})`,
    );
    args.push(...excludeSourceTypes);
  }
  args.push(limit);

  try {
    const { rows } = await turso.execute({
      sql: `SELECT ${ARTICLE_COLUMNS}, ${SAVE_COUNT_COLUMN}
              FROM articles
             WHERE ${where.join(" AND ")}
          ORDER BY published_date DESC
             LIMIT ?`,
      args,
    });
    return rows.map(mapRowToArticle);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("no such table")) {
      await ensureSchema();
      return [];
    }
    throw error;
  }
}

function mapRowToArticle(row: Record<string, unknown>): Article {
  const categories: Category[] = (() => {
    let cats: Category[] = ["General"];
    if (row.categories) {
      try {
        cats = JSON.parse(row.categories as string) as Category[];
      } catch (_) {
        if (row.category) cats = [row.category as Category];
      }
    } else if (row.category) {
      cats = [row.category as Category];
    }
    return cats;
  })();

  return {
    id: String(row.id),
    title: (row.title as string) ?? "",
    summary: (row.summary as string) ?? "",
    source: (row.source as string) ?? "",
    url: (row.url as string) ?? "",
    published_date: (row.published_date as string) ?? "",
    categories,
    image: (row.image_url as string) || undefined,
    sourceType: ((row.source_type as SourceType) ?? "rss") satisfies SourceType,
    status: ((row.status as ArticleStatus) ?? "APPROVED") satisfies ArticleStatus,
    isHighlight: Number(row.is_highlight) === 1,
    highlightAt: (row.highlight_at as string) || null,
    // Only present on queries that select SAVE_COUNT_COLUMN.
    saveCount: row.save_count == null ? undefined : Number(row.save_count),
  };
}

// ── Feature 1 helpers: saved posts ──────────────────────────────────────────

/**
 * Toggle a bookmark for (userId, articleId). Returns the new saved state:
 * true if we just saved it, false if we just un-saved it.
 */
export async function toggleSavedPost(
  userId: string,
  articleId: number,
): Promise<boolean> {
  const turso = getTurso();
  await ensureSchemaOnce();

  const existing = await turso.execute({
    sql: "SELECT 1 FROM saved_posts WHERE user_id = ? AND article_id = ?",
    args: [userId, articleId],
  });

  if (existing.rows.length > 0) {
    await turso.execute({
      sql: "DELETE FROM saved_posts WHERE user_id = ? AND article_id = ?",
      args: [userId, articleId],
    });
    return false;
  }

  await turso.execute({
    sql: "INSERT INTO saved_posts (user_id, article_id) VALUES (?, ?)",
    args: [userId, articleId],
  });
  return true;
}

/** The set of article ids a user has saved — used to light up bookmark icons. */
export async function getSavedArticleIds(userId: string): Promise<Set<string>> {
  const turso = getTurso();
  await ensureSchemaOnce();
  try {
    const { rows } = await turso.execute({
      sql: "SELECT article_id FROM saved_posts WHERE user_id = ?",
      args: [userId],
    });
    return new Set(rows.map((r) => String(r.article_id)));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("no such table")) {
      await ensureSchema();
      return new Set();
    }
    throw error;
  }
}

/** Full article rows a user has saved, newest-saved first (for /saved). */
export async function getSavedArticles(userId: string): Promise<Article[]> {
  const turso = getTurso();
  await ensureSchemaOnce();
  try {
    const { rows } = await turso.execute({
      sql: `SELECT ${ARTICLE_COLUMNS}
              FROM articles a
              JOIN saved_posts s ON s.article_id = a.id
             WHERE s.user_id = ?
          ORDER BY s.created_at DESC`,
      args: [userId],
    });
    return rows.map(mapRowToArticle).map((a) => ({ ...a, saved: true }));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("no such table")) {
      await ensureSchema();
      return [];
    }
    throw error;
  }
}

// ── Feature 3 helpers: submissions, feedback, moderation ────────────────────

export interface SubmissionInput {
  title: string;
  content: string;
  /** Byline / who wrote it. Not an external publication anymore. */
  source: string;
  categories: Category[];
  /** Optional uploaded image URL (Vercel Blob). */
  imageUrl?: string | null;
  feedback: string;
  /** 1–10 website-experience slider score. */
  rating: number;
  submittedBy: string;
}

/**
 * Record a user-*written* article (status PENDING) plus its mandatory feedback
 * (text + slider rating), in one call. Users write the story themselves — there
 * is no external URL — so we mint an internal permalink (/story/<uuid>) which
 * the article page resolves. Returns the new article id.
 */
export async function insertSubmission(
  input: SubmissionInput,
): Promise<number | null> {
  await ensureSchemaOnce();
  // Internal permalink — unique, satisfies the NOT NULL/UNIQUE url column, and
  // routes to app/story/[slug]. No collisions, so submissions never 409.
  const internalUrl = `/story/${crypto.randomUUID()}`;

  const articleId = await insertArticle({
    title: input.title,
    summary: input.content,
    source: input.source,
    url: internalUrl,
    published_date: new Date().toISOString(),
    categories: input.categories,
    image_url: input.imageUrl ?? null,
    source_type: "user",
    status: "PENDING",
    submitted_by: input.submittedBy,
  });

  const turso = getTurso();
  await turso.execute({
    sql: "INSERT INTO feedback (user_id, article_id, rating, message) VALUES (?, ?, ?, ?)",
    args: [input.submittedBy, articleId, input.rating, input.feedback],
  });

  return articleId;
}

/** Look up a single article by its (internal or external) url — for /story. */
export async function getArticleByUrl(url: string): Promise<Article | null> {
  const turso = getTurso();
  await ensureSchemaOnce();
  const { rows } = await turso.execute({
    sql: `SELECT ${ARTICLE_COLUMNS} FROM articles WHERE url = ? LIMIT 1`,
    args: [url],
  });
  return rows.length ? mapRowToArticle(rows[0]) : null;
}

/** All submissions awaiting moderation, oldest first (FIFO queue for admins). */
export async function getPendingArticles(): Promise<Article[]> {
  return getArticles({ status: "PENDING", sourceTypes: ["user"], limit: 200 });
}

/** Approve or reject a submission. Returns true if a row was updated. */
export async function setArticleStatus(
  articleId: number,
  status: ArticleStatus,
): Promise<boolean> {
  const turso = getTurso();
  const result = await turso.execute({
    sql: "UPDATE articles SET status = ? WHERE id = ?",
    args: [status, articleId],
  });
  return result.rowsAffected > 0;
}

// ── Step 2 helpers: admin post management + analytics ───────────────────────

/**
 * Every article regardless of status, newest first — the admin "master list".
 * Includes PENDING and REJECTED so admins can see (and restore) everything.
 */
export async function getAllArticles(limit = 500): Promise<Article[]> {
  const turso = getTurso();
  await ensureSchemaOnce();
  const { rows } = await turso.execute({
    sql: `SELECT ${ARTICLE_COLUMNS} FROM articles
       ORDER BY created_at DESC LIMIT ?`,
    args: [limit],
  });
  return rows.map(mapRowToArticle);
}

/**
 * Soft-delete: flip status to REJECTED so the post drops off every public feed
 * but the row (and its history) survives and can be restored. Returns true if a
 * row changed.
 */
export async function softDeleteArticle(articleId: number): Promise<boolean> {
  return setArticleStatus(articleId, "REJECTED");
}

export interface AdminPostInput {
  title: string;
  summary: string;
  source: string;
  url: string;
  categories: Category[];
  image_url?: string | null;
  isHighlight?: boolean;
}

/**
 * Admin manually adds a post from the dashboard. Stored APPROVED (trusted) and
 * source_type "ecell". If flagged a highlight, we stamp highlight_at = now so
 * the 2-day expiry clock starts. Returns the new id, or null on duplicate URL.
 */
export async function adminCreatePost(
  input: AdminPostInput,
): Promise<number | null> {
  await ensureSchemaOnce();
  return insertArticle({
    title: input.title,
    summary: input.summary,
    source: input.source,
    url: input.url,
    published_date: new Date().toISOString(),
    categories: input.categories,
    image_url: input.image_url ?? null,
    source_type: "ecell",
    status: "APPROVED",
    is_highlight: input.isHighlight ?? false,
    highlight_at: input.isHighlight ? new Date().toISOString() : null,
  });
}

export interface FeedbackAnalytics {
  average: number | null; // null when no rated feedback yet
  count: number; // number of rated submissions
  items: {
    rating: number | null;
    message: string;
    created_at: string;
    source: string;
  }[];
}

/**
 * Standalone site feedback from the review pop-up — no article attached.
 *
 * `message` is allowed to be empty: a reader who scores the site 9/10 and
 * writes nothing has still told us something useful, and forcing a comment to
 * capture a rating is exactly the kind of friction that stops people
 * answering at all.
 */
export async function addSiteFeedback(input: {
  userId?: string | null;
  rating: number | null;
  message: string;
}): Promise<void> {
  await ensureSchemaOnce();
  await getTurso().execute({
    sql: `INSERT INTO feedback (user_id, article_id, rating, message, source)
          VALUES (?, NULL, ?, ?, 'prompt')`,
    args: [input.userId ?? null, input.rating, input.message],
  });
}

/**
 * Feedback analytics for the dashboard: average slider score, how many ratings,
 * and the list of text comments (newest first). Rows with a null rating still
 * appear in `items` but are excluded from the average.
 */
export async function getFeedbackAnalytics(): Promise<FeedbackAnalytics> {
  const turso = getTurso();
  await ensureSchemaOnce();

  const agg = await turso.execute(
    "SELECT AVG(rating) AS average, COUNT(rating) AS count FROM feedback WHERE rating IS NOT NULL",
  );
  const { rows } = await turso.execute(
    "SELECT rating, message, created_at, source FROM feedback ORDER BY created_at DESC LIMIT 200",
  );

  const averageRaw = agg.rows[0]?.average;
  return {
    average: averageRaw == null ? null : Number(averageRaw),
    count: Number(agg.rows[0]?.count ?? 0),
    items: rows.map((r) => ({
      rating: r.rating == null ? null : Number(r.rating),
      message: String(r.message ?? ""),
      created_at: String(r.created_at ?? ""),
      source: String(r.source ?? "submission"),
    })),
  };
}

// ── Curated LinkedIn feed ───────────────────────────────────────────────────

export interface LinkedInFeedEntry {
  id: number;
  urn: string;
  note: string | null;
  position: number;
  created_at: string;
}

/** The curated LinkedIn posts, in display order. */
export async function getLinkedInFeedEntries(
  limit = 25,
): Promise<LinkedInFeedEntry[]> {
  await ensureSchemaOnce();
  const { rows } = await getTurso().execute({
    sql: `SELECT id, urn, note, position, created_at
            FROM linkedin_posts
           ORDER BY position ASC, created_at DESC
           LIMIT ?`,
    args: [limit],
  });

  return rows.map((r) => ({
    id: Number(r.id),
    urn: String(r.urn),
    note: r.note == null ? null : String(r.note),
    position: Number(r.position ?? 0),
    created_at: String(r.created_at ?? ""),
  }));
}

/**
 * Add a curated post. Returns null when the URN is already in the feed, which
 * the route surfaces as a 409 (same contract as adminCreatePost).
 */
export async function addLinkedInFeedEntry(input: {
  urn: string;
  note?: string | null;
  position?: number;
  addedBy?: string | null;
}): Promise<number | null> {
  await ensureSchemaOnce();
  const { rows } = await getTurso().execute({
    sql: `INSERT INTO linkedin_posts (urn, note, position, added_by)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(urn) DO NOTHING
          RETURNING id`,
    args: [
      input.urn,
      input.note ?? null,
      input.position ?? 0,
      input.addedBy ?? null,
    ],
  });

  return rows.length ? Number(rows[0].id) : null;
}

/** Remove a curated post. Returns false when the id wasn't in the feed. */
export async function deleteLinkedInFeedEntry(id: number): Promise<boolean> {
  await ensureSchemaOnce();
  const result = await getTurso().execute({
    sql: "DELETE FROM linkedin_posts WHERE id = ?",
    args: [id],
  });
  return (result.rowsAffected ?? 0) > 0;
}

// ── For You: user interests ─────────────────────────────────────────────────

/** The categories this reader has opted into. Empty set = not configured yet. */
export async function getUserInterests(userId: string): Promise<Category[]> {
  await ensureSchemaOnce();
  const { rows } = await getTurso().execute({
    sql: "SELECT category FROM user_interests WHERE user_id = ? ORDER BY category",
    args: [userId],
  });
  return rows.map((r) => String(r.category) as Category);
}

/**
 * Replace this user's interests with exactly `categories`.
 *
 * Delete-then-insert inside a transaction rather than diffing: the set is at
 * most a handful of rows, and doing it atomically means a failure part-way
 * can't leave the reader with half their old topics and half their new ones.
 * Passing an empty array clears them, which is how "reset" works.
 */
export async function setUserInterests(
  userId: string,
  categories: Category[],
): Promise<void> {
  await ensureSchemaOnce();

  // De-duplicate so a repeated category can't trip the composite primary key.
  const unique = [...new Set(categories)];

  const tx = await getTurso().transaction("write");
  try {
    await tx.execute({
      sql: "DELETE FROM user_interests WHERE user_id = ?",
      args: [userId],
    });
    for (const category of unique) {
      await tx.execute({
        sql: "INSERT INTO user_interests (user_id, category) VALUES (?, ?)",
        args: [userId, category],
      });
    }
    await tx.commit();
  } catch (error) {
    await tx.rollback();
    throw error;
  }
}

// ── Weekly digest subscriptions ─────────────────────────────────────────────

export interface DigestSubscription {
  userId: string;
  email: string;
  unsubscribeToken: string;
  lastSentAt: string | null;
}

/** Is this reader currently subscribed to the weekly digest? */
export async function getDigestSubscription(
  userId: string,
): Promise<DigestSubscription | null> {
  await ensureSchemaOnce();
  const { rows } = await getTurso().execute({
    sql: "SELECT user_id, email, unsubscribe_token, last_sent_at FROM digest_subscriptions WHERE user_id = ?",
    args: [userId],
  });
  if (!rows.length) return null;
  const r = rows[0];
  return {
    userId: String(r.user_id),
    email: String(r.email),
    unsubscribeToken: String(r.unsubscribe_token),
    lastSentAt: r.last_sent_at == null ? null : String(r.last_sent_at),
  };
}

/**
 * Subscribe (or re-subscribe) to the weekly digest.
 *
 * `ON CONFLICT ... DO UPDATE` rather than delete-then-insert: re-subscribing
 * with a changed email must not hand out a fresh unsubscribe_token, since any
 * copy of the digest already sitting in an old inbox would carry the previous
 * token and silently stop being able to unsubscribe.
 */
export async function subscribeToDigest(
  userId: string,
  email: string,
): Promise<void> {
  await ensureSchemaOnce();
  // 32 bytes of randomness in the unsubscribe link — guessable tokens would
  // let anyone unsubscribe anyone else.
  const token = crypto.randomUUID() + crypto.randomUUID();
  await getTurso().execute({
    sql: `INSERT INTO digest_subscriptions (user_id, email, unsubscribe_token)
          VALUES (?, ?, ?)
          ON CONFLICT(user_id) DO UPDATE SET email = excluded.email`,
    args: [userId, email, token],
  });
}

/** Self-service unsubscribe from the signed-in settings UI. */
export async function unsubscribeFromDigestByUserId(
  userId: string,
): Promise<void> {
  await ensureSchemaOnce();
  await getTurso().execute({
    sql: "DELETE FROM digest_subscriptions WHERE user_id = ?",
    args: [userId],
  });
}

/**
 * The one-click unsubscribe link in the email footer resolves here — no
 * sign-in required, since demanding a login to leave a mailing list is exactly
 * the kind of friction that turns into spam complaints instead.
 */
export async function unsubscribeFromDigestByToken(
  token: string,
): Promise<boolean> {
  await ensureSchemaOnce();
  const result = await getTurso().execute({
    sql: "DELETE FROM digest_subscriptions WHERE unsubscribe_token = ?",
    args: [token],
  });
  return (result.rowsAffected ?? 0) > 0;
}

/** Every active subscription, for the weekly cron to iterate. */
export async function getAllDigestSubscriptions(): Promise<
  DigestSubscription[]
> {
  await ensureSchemaOnce();
  const { rows } = await getTurso().execute(
    "SELECT user_id, email, unsubscribe_token, last_sent_at FROM digest_subscriptions",
  );
  return rows.map((r) => ({
    userId: String(r.user_id),
    email: String(r.email),
    unsubscribeToken: String(r.unsubscribe_token),
    lastSentAt: r.last_sent_at == null ? null : String(r.last_sent_at),
  }));
}

export async function markDigestSent(userId: string): Promise<void> {
  await getTurso().execute({
    sql: "UPDATE digest_subscriptions SET last_sent_at = datetime('now') WHERE user_id = ?",
    args: [userId],
  });
}

// ── Ingest run log ──────────────────────────────────────────────────────────

export interface IngestRunInput {
  /** Which pipeline ran — "rss" or "linkedin". */
  source: string;
  ok: boolean;
  feedsProcessed?: number;
  itemsSeen?: number;
  inserted?: number;
  skippedExisting?: number;
  errors?: { feed: string; message: string }[];
  durationMs?: number;
}

export interface IngestRun extends Required<Omit<IngestRunInput, "errors">> {
  id: number;
  errors: { feed: string; message: string }[];
  created_at: string;
}

/**
 * Record the outcome of one cron ingest.
 *
 * Deliberately never throws: a failure to write the *log* must not turn a
 * successful ingest into a 500, and must not mask the real error when the
 * ingest itself failed.
 */
export async function recordIngestRun(input: IngestRunInput): Promise<void> {
  try {
    await ensureSchemaOnce();
    const turso = getTurso();
    await turso.execute({
      sql: `INSERT INTO ingest_runs
              (source, ok, feeds_processed, items_seen, inserted,
               skipped_existing, errors, duration_ms)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        input.source,
        input.ok ? 1 : 0,
        input.feedsProcessed ?? 0,
        input.itemsSeen ?? 0,
        input.inserted ?? 0,
        input.skippedExisting ?? 0,
        input.errors?.length ? JSON.stringify(input.errors) : null,
        input.durationMs ?? 0,
      ],
    });

    // Keep the log bounded. This table gets a row every few hours forever, and
    // nothing else would ever clean it up.
    await turso.execute(
      "DELETE FROM ingest_runs WHERE created_at < datetime('now', '-30 days')",
    );
  } catch (error) {
    console.error("Could not record ingest run:", error);
  }
}

/** Most recent ingest runs, newest first — powers the admin health panel. */
export async function getRecentIngestRuns(limit = 8): Promise<IngestRun[]> {
  await ensureSchemaOnce();
  const { rows } = await getTurso().execute({
    sql: `SELECT id, source, ok, feeds_processed, items_seen, inserted,
                 skipped_existing, errors, duration_ms, created_at
            FROM ingest_runs
        ORDER BY created_at DESC
           LIMIT ?`,
    args: [limit],
  });

  return rows.map((r) => {
    let errors: { feed: string; message: string }[] = [];
    if (r.errors) {
      try {
        errors = JSON.parse(String(r.errors));
      } catch {
        errors = [];
      }
    }
    return {
      id: Number(r.id),
      source: String(r.source ?? ""),
      ok: Number(r.ok) === 1,
      feedsProcessed: Number(r.feeds_processed ?? 0),
      itemsSeen: Number(r.items_seen ?? 0),
      inserted: Number(r.inserted ?? 0),
      skippedExisting: Number(r.skipped_existing ?? 0),
      errors,
      durationMs: Number(r.duration_ms ?? 0),
      created_at: String(r.created_at ?? ""),
    };
  });
}
