import { NextResponse } from "next/server";
import { z } from "zod";
import { ACTIVE_TOKENS } from "@/config/tokens";
import { sessionWallet } from "@/lib/auth";
import { db } from "@/lib/db";
import { countTransfers, transferCost, validateSquad, type Chip } from "@/lib/game/scoring";
import { ensureRound, livePrices, scoreRow } from "@/lib/game/service";
import { liveRound, openRound, type League } from "@/lib/game/time";

export const dynamic = "force-dynamic";

const leagueOf = (v: unknown): League => (v === "sprint" ? "sprint" : "global");

export async function GET(req: Request) {
  const wallet = await sessionWallet();
  if (!wallet) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const league = leagueOf(new URL(req.url).searchParams.get("league"));
  const open = await ensureRound(openRound(league));
  const live = await ensureRound(liveRound(league));
  const [openSquad, liveSquad, chips, prev] = await Promise.all([
    db().getSquad(wallet, open.id),
    db().getSquad(wallet, live.id),
    db().chipsUsed(wallet),
    db().previousSquad(wallet, league, open.starts_at),
  ]);
  let liveScored = liveSquad;
  let prices: Record<string, number> = {};
  if (liveSquad && live.start_prices) {
    prices = await livePrices();
    liveScored = scoreRow(live, liveSquad, prices);
  }
  return NextResponse.json({
    wallet,
    league,
    open: { round: { id: open.id, startsAt: open.starts_at, endsAt: open.ends_at }, squad: openSquad },
    live: {
      round: { id: live.id, startsAt: live.starts_at, endsAt: live.ends_at, startPrices: live.start_prices, excluded: live.excluded },
      squad: liveScored,
      prices,
    },
    previousPicks: prev?.picks ?? null,
    chipsUsed: chips,
  });
}

const Body = z.object({
  league: z.enum(["global", "sprint"]),
  picks: z.array(z.object({ coingeckoId: z.string(), call: z.enum(["bull", "bear"]) })).length(3),
  captain: z.string(),
  chip: z.enum(["triple_captain", "weekend_warrior", "free_hit"]).nullable().optional(),
});

export async function POST(req: Request) {
  const wallet = await sessionWallet();
  if (!wallet) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid squad" }, { status: 400 });
  const { league, picks, captain } = parsed.data;
  const chip: Chip | null = league === "global" ? (parsed.data.chip ?? null) : null; // no chips in the Sprint

  const r = openRound(league);
  if (Date.now() >= r.start) return NextResponse.json({ error: "Squads are locked for this round" }, { status: 409 });
  const round = await ensureRound(r);
  const allowed = ACTIVE_TOKENS.map((t) => t.coingeckoId).filter((id) => !round.excluded.includes(id));
  const errors = validateSquad({ picks, captain, chip }, { allowed, credits: round.credits });

  if (chip) {
    const used = await db().chipsUsed(wallet);
    if (used.some((u) => u.chip === chip && u.round_id !== round.id)) errors.push("You already used that chip this season.");
  }
  if (errors.length) return NextResponse.json({ error: errors.join(" ") }, { status: 400 });

  // Transfers (global league only; the Sprint is a fresh pick each day)
  let transfers = 0;
  let hit = 0;
  if (league === "global") {
    const prev = await db().previousSquad(wallet, league, round.starts_at);
    transfers = countTransfers(prev?.picks, picks);
    hit = transferCost(transfers, chip);
  }

  await db().upsertUser(wallet);
  await db().upsertSquad({
    wallet,
    round_id: round.id,
    league,
    picks,
    captain,
    chip,
    transfers,
    transfer_hit: hit,
    points: -hit,
    breakdown: null,
  });
  if (league === "global") {
    if (chip) await db().setChip(wallet, chip, round.id);
    else await db().clearChip(wallet, round.id);
  }
  return NextResponse.json({ ok: true, roundId: round.id, transfers, transferHit: hit });
}
