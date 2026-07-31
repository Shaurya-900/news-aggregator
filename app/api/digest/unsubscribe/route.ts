import { NextResponse } from "next/server";
import { unsubscribeFromDigestByToken } from "@/lib/db";

// @libsql/client needs the Node.js runtime.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/digest/unsubscribe?token=...
 *
 * The link in every digest email footer. Deliberately unauthenticated — the
 * token itself (32 random bytes, see subscribeToDigest) is the credential, so
 * a reader can leave the list with one click from their inbox instead of
 * being made to sign in first. Renders its own minimal confirmation page
 * rather than redirecting into the app, since a signed-out click shouldn't
 * bounce through Clerk on its way to "you're unsubscribed."
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");

  const removed = token ? await unsubscribeFromDigestByToken(token) : false;

  const message = removed
    ? "You've been unsubscribed from the weekly digest."
    : "That link has already been used, or isn't valid.";

  return new NextResponse(page(message), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

function page(message: string): string {
  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>E-Cell Gazette</title></head>
  <body style="margin:0; padding:0; background:#f5f7fc; font-family: Georgia, serif;">
    <div style="max-width: 480px; margin: 15vh auto; padding: 32px; background: #fff; border: 1px solid #d6dcee; border-top: 3px solid #376ff4; text-align: center;">
      <h1 style="font-size: 18px; color: #0f1b3d; margin: 0 0 12px;">E-Cell Gazette</h1>
      <p style="font-size: 14px; color: #3c4260; line-height: 1.6; margin: 0;">${message}</p>
      <a href="/" style="display: inline-block; margin-top: 20px; font-family: Arial, sans-serif; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #376ff4; text-decoration: none;">Back to the Gazette →</a>
    </div>
  </body>
</html>`;
}
