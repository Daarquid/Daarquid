import "server-only";
import { ACTIVE_TOKENS, TOKENS } from "@/config/tokens";
import { bestPoolLiquidity, marketChartRange, simplePrice } from "../coingecko";
import { db, type RoundRow, type SquadRow } from "../db";
import {
  creditPrices,
  liquidityExclusions,
  scoreSquad,
  TWAP_WINDOW_MS,
  twap,
  weekendStart,
  type Snapshot,
} from "./scoring";
import { liveRound, openRound, previousRound, roundAt, type League, type Round } from "./time";

const HOUR = 3600_000;
const iso = (t: number) => new Date(t).toISOString();
export const hourBucket = (t: number) => Math.floor(t / HOUR) * HOUR;
const ids = () => ACTIVE_TOKENS.map((t) => t.coingeckoId);

/** Popularity of each company in the most recent round of this league that has squads. */
async function lastPickCounts(league: League, before: Round): Promise<Record<string, number>> {
  const prev = roundAt(league, before.start - 1);
  const prev2 = roundAt(league, prev.start - 1);
  for (const r of [prev, prev2]) {
    const squads = await db().listSquads(r.id);
    if (squads.length) {
      const counts: Record<string, number> = {};
      for (const s of squads) for (const p of s.picks) counts[p.coingeckoId] = (counts[p.coingeckoId] ?? 0) + 1;
      return counts;
    }
  }
  return {};
}

/** Create the round row if missing (credits + liquidity exclusions fixed at creation). */
export async function ensureRound(r: Round): Promise<RoundRow> {
  const existing = await db().getRound(r.id);
  if (existing) return existing;
  const liq = await db().latestLiquidity();
  const row: RoundRow = {
    id: r.id,
    league: r.league,
    starts_at: iso(r.start),
    ends_at: iso(r.end),
    status: Date.now() >= r.start ? "live" : "open",
    credits: creditPrices(ids(), await lastPickCounts(r.league, r)),
    excluded: liquidityExclusions(liq).filter((id) => ids().includes(id)),
    start_prices: null,
    weekend_prices: null,
    end_prices: null,
  };
  await db().upsertRound(row);
  return row;
}

/** Hourly snapshots for one coin around `t`, backfilled from CoinGecko market_chart/range if thin. */
async function snapshotsAround(id: string, t: number): Promise<Snapshot[]> {
  const from = t - TWAP_WINDOW_MS;
  const rows = await db().getPrices([id], iso(from), iso(t));
  let snaps = rows.map((r) => ({ t: Date.parse(r.taken_at), price: r.price_usd }));
  if (snaps.length < 4) {
    try {
      const chart = await marketChartRange(id, from - HOUR, t);
      const byHour = new Map<number, number[]>();
      for (const [ts, p] of chart.prices) {
        if (ts < from || ts > t) continue;
        const h = hourBucket(ts);
        byHour.set(h, [...(byHour.get(h) ?? []), p]);
      }
      const backfill = [...byHour].map(([h, ps]) => ({ t: h, price: ps.reduce((a, b) => a + b, 0) / ps.length }));
      if (backfill.length) {
        await db().upsertPrices(backfill.map((b) => ({ coingecko_id: id, taken_at: iso(b.t), price_usd: b.price })));
        const have = new Set(snaps.map((s) => s.t));
        snaps = [...snaps, ...backfill.filter((b) => !have.has(b.t))];
      }
    } catch {
      /* keep what we have */
    }
  }
  return snaps;
}

export async function twapPrices(t: number, windowMs = TWAP_WINDOW_MS): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const id of ids()) {
    const v = twap(await snapshotsAround(id, t), t, windowMs);
    if (v) out[id] = v;
  }
  return out;
}

export async function livePrices(): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  try {
    const p = await simplePrice(ids());
    for (const id of ids()) if (p[id]?.usd) out[id] = p[id].usd!;
  } catch {}
  if (Object.keys(out).length < ids().length) {
    for (const r of await db().latestPrices()) out[r.coingecko_id] ??= r.price_usd;
  }
  return out;
}

export function scoreRow(round: RoundRow, s: SquadRow, endPrices: Record<string, number>): SquadRow {
  const res = scoreSquad(
    { picks: s.picks, captain: s.captain, chip: s.chip },
    { start: round.start_prices ?? {}, end: endPrices, weekend: round.weekend_prices ?? undefined },
    { excluded: round.excluded, transferHit: s.transfer_hit },
  );
  return { ...s, points: res.total, breakdown: res.picks };
}

async function rescoreRound(round: RoundRow, endPrices: Record<string, number>) {
  const squads = await db().listSquads(round.id);
  for (const s of squads) await db().upsertSquad(scoreRow(round, s, endPrices));
  return squads.length;
}

export type JobLog = string[];

/** The hourly job. Idempotent — safe to call any number of times. */
export async function runSnapshotJob(now = Date.now()): Promise<JobLog> {
  const log: JobLog = [];
  const h = hourBucket(now);

  // 1. prices
  const p = await simplePrice(ids());
  const priceRows = ids()
    .filter((id) => p[id]?.usd)
    .map((id) => ({ coingecko_id: id, taken_at: iso(h), price_usd: p[id].usd! }));
  await db().upsertPrices(priceRows);
  log.push(`saved ${priceRows.length} prices @ ${iso(h)}`);

  // 2. liquidity (anti-cheat)
  const liqRows = [];
  for (const t of ACTIVE_TOKENS) {
    liqRows.push({ coingecko_id: t.coingeckoId, taken_at: iso(h), liquidity_usd: await bestPoolLiquidity(t.mint) });
    await new Promise((r) => setTimeout(r, 2100)); // stay under the free-tier rate limit
  }
  await db().upsertLiquidity(liqRows);
  log.push(`liquidity: ${liqRows.map((r) => `${r.coingecko_id}=${r.liquidity_usd === null ? "?" : Math.round(r.liquidity_usd)}`).join(", ")}`);

  const current: Record<string, number> = Object.fromEntries(priceRows.map((r) => [r.coingecko_id, r.price_usd]));

  for (const league of ["global", "sprint"] as League[]) {
    await ensureRound(openRound(league, now));

    // 3. finish the previous round
    const prev = await db().getRound(previousRound(league, now).id);
    if (prev && prev.status !== "final") {
      const end = await twapPrices(Date.parse(prev.ends_at));
      const start = prev.start_prices ?? (await twapPrices(Date.parse(prev.starts_at)));
      const final = { ...prev, start_prices: start, end_prices: end, status: "final" as const };
      await db().upsertRound(final);
      const n = await rescoreRound(final, end);
      log.push(`${prev.id}: final, ${n} squads scored`);
    }

    // 4. lock + live-score the running round
    const live = await ensureRound(liveRound(league, now));
    let row = live;
    if (!row.start_prices) {
      const liq = await db().latestLiquidity();
      row = {
        ...row,
        status: "live",
        start_prices: await twapPrices(Date.parse(row.starts_at)),
        excluded: liquidityExclusions(liq).filter((id) => ids().includes(id)),
      };
      await db().upsertRound(row);
      log.push(`${row.id}: locked, start TWAP set`);
    }
    if (league === "global" && !row.weekend_prices && now >= weekendStart(Date.parse(row.starts_at))) {
      row = { ...row, weekend_prices: await twapPrices(weekendStart(Date.parse(row.starts_at)), HOUR) };
      await db().upsertRound(row);
      log.push(`${row.id}: weekend prices set`);
    }
    const n = await rescoreRound(row, current);
    log.push(`${row.id}: live, ${n} squads rescored`);
  }
  return log;
}

export const tokenMeta = (id: string) => TOKENS.find((t) => t.coingeckoId === id);
