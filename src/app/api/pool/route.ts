import { NextResponse } from "next/server";
import { ACTIVE_TOKENS } from "@/config/tokens";
import { marketChart, markets } from "@/lib/coingecko";
import { db } from "@/lib/db";
import { ensureRound } from "@/lib/game/service";
import { DEFAULT_CREDITS } from "@/lib/game/scoring";
import { openRound, type League } from "@/lib/game/time";

export const dynamic = "force-dynamic";

function downsample(points: [number, number][], n = 42): number[] {
  if (points.length <= n) return points.map((p) => p[1]);
  const step = points.length / n;
  return Array.from({ length: n }, (_, i) => points[Math.floor(i * step)][1]).concat(points[points.length - 1][1]);
}

export async function GET(req: Request) {
  const league = (new URL(req.url).searchParams.get("league") === "sprint" ? "sprint" : "global") as League;
  const r = openRound(league);
  const round = await ensureRound(r);
  const ids = ACTIVE_TOKENS.map((t) => t.coingeckoId);
  const [mkts, liq] = await Promise.all([markets(ids).catch(() => []), db().latestLiquidity()]);
  const sparks = await Promise.all(
    ids.map((id) =>
      marketChart(id, 7)
        .then((c) => downsample(c.prices))
        .catch(() => [] as number[]),
    ),
  );
  const tokens = ACTIVE_TOKENS.map((t, i) => {
    const m = mkts.find((x) => x.id === t.coingeckoId);
    return {
      id: t.coingeckoId,
      name: t.name,
      symbol: t.symbol,
      mint: t.mint,
      image: t.logo,
      price: m?.current_price ?? null,
      change24h: m?.price_change_percentage_24h ?? null,
      volume24h: m?.total_volume ?? null,
      spark: sparks[i],
      credits: round.credits[t.coingeckoId] ?? DEFAULT_CREDITS,
      excluded: round.excluded.includes(t.coingeckoId),
      liquidity: liq[t.coingeckoId] ?? null,
    };
  });
  return NextResponse.json({
    league,
    round: { id: round.id, startsAt: round.starts_at, endsAt: round.ends_at },
    tokens,
    source: "CoinGecko",
  });
}
