import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getFeedbackAnalytics } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET — feedback analytics: average slider score, count, and text comments. */
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const analytics = await getFeedbackAnalytics();
  return NextResponse.json(analytics);
}
