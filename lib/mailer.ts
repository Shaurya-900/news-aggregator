import { Resend } from "resend";

/**
 * Thin Resend wrapper for the weekly digest.
 *
 * No provider is configured yet — RESEND_API_KEY doesn't exist in this
 * deployment. Rather than have the cron route throw on every run until it's
 * added, this mirrors the existing lib/linkedin.ts convention: missing
 * configuration is a clean no-op, not an error, so "digest isn't set up yet"
 * and "digest send failed" stay distinguishable in the logs/admin panel.
 *
 * Required env vars once you have a Resend account:
 *   RESEND_API_KEY — from resend.com
 *   RESEND_FROM    — e.g. "E-Cell Gazette <digest@yourdomain.com>". Needs a
 *                    domain verified in Resend; until then their shared
 *                    onboarding sender (onboarding@resend.dev) only delivers
 *                    to the Resend account's own verified email, which is
 *                    fine for testing but not for real subscribers.
 */
let client: Resend | null | undefined;

function getClient(): Resend | null {
  if (client !== undefined) return client;
  const apiKey = process.env.RESEND_API_KEY;
  client = apiKey ? new Resend(apiKey) : null;
  return client;
}

export function isMailerConfigured(): boolean {
  return getClient() !== null;
}

export async function sendDigestEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const resend = getClient();
  if (!resend) {
    return { ok: false, error: "RESEND_API_KEY is not set" };
  }

  const from = process.env.RESEND_FROM ?? "E-Cell Gazette <onboarding@resend.dev>";

  const { error } = await resend.emails.send({
    from,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
