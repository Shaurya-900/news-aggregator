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
        image_url      TEXT,
        source_type    TEXT NOT NULL DEFAULT 'rss',
        status         TEXT NOT NULL DEFAULT 'APPROVED',
        submitted_by   TEXT,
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
    created_at:
      "ALTER TABLE articles ADD COLUMN created_at TEXT DEFAULT (datetime('now'))",
  };

  for (const [column, sql] of Object.entries(columnMigrations)) {
    if (!existingColumns.has(column)) {
      await turso.execute(sql);
    }
  }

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

  // ── Feature 3: mandatory website feedback ─────────────────────────────────
  // Every user submission carries one required feedback message. article_id
  // links it to the submitted article (nullable so standalone feedback is
  // possible later).
  await turso.execute(
    `CREATE TABLE IF NOT EXISTS feedback (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id    TEXT,
        article_id INTEGER,
        message    TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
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
}

export interface ArticleInput {
  title: string;
  summary: string;
  source: string;
  url: string;
  published_date: string;
  category: Category;
  image_url?: string | null;
  // Optional so the RSS pipeline can keep calling insertArticle unchanged; both
  // default to the "trusted, publicly visible" values below.
  source_type?: SourceType;
  status?: ArticleStatus;
  submitted_by?: string | null;
}

/**
 * Insert one article, ignoring duplicates by URL. Returns the new row's id, or
 * null if it already existed (URL conflict).
 */
export async function insertArticle(
  article: ArticleInput,
): Promise<number | null> {
  const turso = getTurso();
  const result = await turso.execute({
    sql: `INSERT INTO articles
            (title, summary, source, url, published_date, category, image_url,
             source_type, status, submitted_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(url) DO NOTHING`,
    args: [
      article.title,
      article.summary,
      article.source,
      article.url,
      article.published_date,
      article.category,
      article.image_url ?? null,
      article.source_type ?? "rss",
      article.status ?? "APPROVED",
      article.submitted_by ?? null,
    ],
  });
  if (result.rowsAffected === 0) return null;
  return Number(result.lastInsertRowid);
}

// Column list shared by every article query so the shapes stay in sync. `id`
// uses the real primary key (not rowid) because saved_posts references it.
const ARTICLE_COLUMNS = `id, title, summary, source, url, published_date,
  category, image_url, source_type, status`;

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
      sql: `SELECT ${ARTICLE_COLUMNS}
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
  return {
    id: String(row.id),
    title: (row.title as string) ?? "",
    summary: (row.summary as string) ?? "",
    source: (row.source as string) ?? "",
    url: (row.url as string) ?? "",
    published_date: (row.published_date as string) ?? "",
    category: ((row.category as Category) ?? "General") satisfies Category,
    image: (row.image_url as string) || undefined,
    sourceType: ((row.source_type as SourceType) ?? "rss") satisfies SourceType,
    status: ((row.status as ArticleStatus) ?? "APPROVED") satisfies ArticleStatus,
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
  url: string;
  feedback: string;
  submittedBy: string;
}

/**
 * Record a user-submitted article (status PENDING) plus its mandatory feedback,
 * in one call. Returns the new article id, or null if the URL already exists.
 */
export async function insertSubmission(
  input: SubmissionInput,
): Promise<number | null> {
  await ensureSchemaOnce();
  const articleId = await insertArticle({
    title: input.title,
    summary: input.content,
    source: "Community submission",
    url: input.url,
    published_date: new Date().toISOString(),
    category: "General",
    source_type: "user",
    status: "PENDING",
    submitted_by: input.submittedBy,
  });

  // Feedback is required by the form, so always store it — even on a duplicate
  // URL — so no feedback is silently lost.
  const turso = getTurso();
  await turso.execute({
    sql: "INSERT INTO feedback (user_id, article_id, message) VALUES (?, ?, ?)",
    args: [input.submittedBy, articleId, input.feedback],
  });

  return articleId;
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
