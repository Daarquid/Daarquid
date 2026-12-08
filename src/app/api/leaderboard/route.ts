import { NextResponse } from "next/server";
import { sessionWallet } from "@/lib/auth";
import { db } from "@/lib/db";
import { liveRound, previousRound, roundById, type League } from "@/lib/game/time";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const league = (sp.get("league") === "sprint" ? "sprint" : "global") as League;
  const which = sp.get("round") ?? "live";
  const r = which === "previous" ? previousRound(league) : which === "live" ? liveRound(league) : roundById(which);
  if (!r) return NextResponse.json({ error: "bad round" }, { status: 400 });
  const [row, squads, me] = await Promise.all([db().getRound(r.id), db().listSquads(r.id), sessionWallet()]);
  const sorted = squads
    .sort((a, b) => b.points - a.points || (a.created_at ?? "").localeCompare(b.created_at ?? ""))
    .map((s, i) => ({ rank: i + 1, wallet: s.wallet, points: s.points, picks: s.picks, captain: s.captain, chip: s.chip }));
  return NextResponse.json({
    league,
    round: { id: r.id, startsAt: new Date(r.start).toISOString(), endsAt: new Date(r.end).toISOString(), status: row?.status ?? "open" },
    entries: sorted.slice(0, 100),
    total: sorted.length,
    me: me ? (sorted.find((s) => s.wallet === me) ?? null) : null,
  });
}
