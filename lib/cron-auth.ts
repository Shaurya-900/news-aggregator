import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

/**
 * Bearer-token guard shared by the cron routes.
 *
 * Both routes previously did `if (secret) { ...check... }`, which fails *open*:
 * with CRON_SECRET unset, anyone who guessed the URL could trigger a full RSS
 * sweep — fifteen outbound fetches and hundreds of database writes per request.
 * That was survivable while the endpoint was obscure, but it now has a
 * published schedule in a public workflow file, so it fails closed instead:
 * missing configuration is a 503, not an open door.
 *
 * Localhost is exempt so `npm run dev` doesn't need the secret set.
 */
export function checkCronAuth(request: Request): NextResponse | null {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      console.error("CRON_SECRET is not set — refusing to run the ingest.");
      return NextResponse.json(
        { ok: false, error: "Cron is not configured on this deployment." },
        { status: 503 },
      );
    }
    return null; // development convenience only
  }

  const header = request.headers.get("authorization") ?? "";
  return matches(header, `Bearer ${secret}`)
    ? null
    : NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

/**
 * Constant-time compare. The values are hashed first so that differing lengths
 * don't make timingSafeEqual throw (and don't leak the secret's length).
 */
function matches(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}
