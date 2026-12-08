import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { runSnapshotJob } from "@/lib/game/service";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Hourly job. Called by Supabase pg_cron (header x-cron-secret), the GitHub Actions
 * backup, and Vercel's daily cron (Authorization: Bearer CRON_SECRET).
 */
async function handle(req: Request) {
  const h = req.headers;
  const given = h.get("x-cron-secret") ?? h.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!env.cronSecret || given !== env.cronSecret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const log = await runSnapshotJob();
    return NextResponse.json({ ok: true, log });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
export const GET = handle;
export const POST = handle;
