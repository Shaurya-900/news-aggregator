import { NextResponse } from "next/server";
import { checkCronAuth } from "@/lib/cron-auth";
import {
  getAllDigestSubscriptions,
  getArticles,
  getUserInterests,
  markDigestSent,
} from "@/lib/db";
import { renderDigestEmail, selectDigestArticles, shouldSkipDigest } from "@/lib/digest";
import { isMailerConfigured, sendDigestEmail } from "@/lib/mailer";

// @libsql/client needs the Node.js runtime.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// One run emails every subscriber in sequence; generous ceiling for a small list.
export const maxDuration = 60;

/**
 * Cron endpoint: sends the weekly digest to every subscribed reader.
 *
 * Scheduled from .github/workflows/weekly-digest.yml (same GitHub Actions
 * pattern as the RSS refresh — Vercel Hobby's cron cadence can't do "once a
 * week" any more precisely than "once a day" anyway, so there's no Vercel
 * Cron entry for this one; the GitHub schedule is the only trigger).
 *
 * A missing RESEND_API_KEY is a clean 200 no-op, not a failure — see
 * lib/mailer.ts. That means this can ship and be scheduled today; it starts
 * actually sending the moment the env var is added, with no code change.
 */
export async function GET(request: Request) {
  const denied = checkCronAuth(request);
  if (denied) return denied;

  if (!isMailerConfigured()) {
    return NextResponse.json({
      ok: true,
      skipped: "RESEND_API_KEY is not set — digest sending is not configured yet.",
    });
  }

  try {
    const [subscriptions, articles] = await Promise.all([
      getAllDigestSubscriptions(),
      // One fetch shared across every subscriber rather than one query each.
      // 500 comfortably covers a week even at the 3-hourly ingest cadence.
      getArticles({ limit: 500 }),
    ]);

    let sent = 0;
    let emptyForSubscriber = 0;
    const failures: { userId: string; error: string }[] = [];

    for (const sub of subscriptions) {
      try {
        const interests = await getUserInterests(sub.userId);
        const picked = selectDigestArticles(articles, new Set(interests));

        if (shouldSkipDigest(picked)) {
          emptyForSubscriber++;
          continue;
        }

        const email = renderDigestEmail(picked, interests, sub.unsubscribeToken);
        const result = await sendDigestEmail({
          to: sub.email,
          subject: email.subject,
          html: email.html,
          text: email.text,
        });

        if (result.ok) {
          sent++;
          await markDigestSent(sub.userId);
        } else {
          failures.push({ userId: sub.userId, error: result.error });
        }
      } catch (error) {
        failures.push({
          userId: sub.userId,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    const summary = {
      ok: failures.length === 0,
      subscribers: subscriptions.length,
      sent,
      skippedNoNewStories: emptyForSubscriber,
      failures,
    };

    // 502 for "some sends failed" mirrors the RSS cron's convention — the
    // GitHub workflow already treats that as a partial-failure, not a hard
    // error, so per-subscriber send failures don't red-flag the whole run.
    return NextResponse.json(summary, { status: summary.ok ? 200 : 502 });
  } catch (error) {
    console.error("Digest cron failed:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
