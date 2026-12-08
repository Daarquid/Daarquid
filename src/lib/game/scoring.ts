/**
 * Pure scoring engine — no I/O. Every rule of the game lives here so it can be
 * unit-tested (see scoring.test.ts).
 */

export type Call = "bull" | "bear";
export type Chip = "triple_captain" | "weekend_warrior" | "free_hit";

export type Pick = { coingeckoId: string; call: Call };

export type Squad = {
  picks: Pick[]; // exactly 3
  captain: string; // coingeckoId of one pick
  chip?: Chip | null;
};

export type Snapshot = { t: number; price: number }; // t = unix ms

export const POINTS_PER_PCT = 10;
export const PICK_CAP = 300;
export const TRANSFER_HIT = 4;
export const FREE_TRANSFERS = 1;
export const TWAP_WINDOW_MS = 6 * 60 * 60 * 1000;
export const MIN_LIQUIDITY_USD = 20_000;
export const SQUAD_SIZE = 3;
export const BUDGET = 100;
export const DEFAULT_CREDITS = 33;

/** Average of hourly snapshots in [t - 6h, t]. null if there are none. */
export function twap(snaps: Snapshot[], t: number, windowMs = TWAP_WINDOW_MS): number | null {
  const inWin = snaps.filter((s) => s.t <= t && s.t >= t - windowMs && s.price > 0);
  if (inWin.length === 0) return null;
  return inWin.reduce((a, s) => a + s.price, 0) / inWin.length;
}

/** Saturday 00:00 UTC of the week containing `start` (gameweeks start Monday). */
export function weekendStart(gwStart: number): number {
  return gwStart + 5 * 24 * 60 * 60 * 1000;
}

export function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export type PriceInputs = {
  /** Start TWAP per coin. */
  start: Record<string, number>;
  /** End TWAP (or live price while the week is running). */
  end: Record<string, number>;
  /** Price at Saturday 00:00 UTC; only needed for Weekend Warrior. */
  weekend?: Record<string, number>;
};

export type PickScore = {
  coingeckoId: string;
  call: Call;
  movePct: number; // raw % move start→end
  multiplier: number; // captain 2/3, else 1
  points: number; // after captain, weekend and cap
  capped: boolean;
  excluded: boolean;
};

export type SquadScore = { picks: PickScore[]; transferHit: number; total: number };

/**
 * Scores one squad.
 * - 10 pts per 1% in the called direction (bear flips the sign).
 * - Captain ×2, Triple Captain ×3.
 * - Weekend Warrior: the Sat+Sun part of the move counts double.
 * - Each pick's final contribution is capped at ±300.
 * - Excluded (illiquid) tokens score 0.
 * - Transfer hits are subtracted from the total.
 */
export function scoreSquad(
  squad: Squad,
  prices: PriceInputs,
  opts: { excluded?: string[]; transferHit?: number } = {},
): SquadScore {
  const excluded = new Set(opts.excluded ?? []);
  const picks: PickScore[] = squad.picks.map((p) => {
    const s = prices.start[p.coingeckoId];
    const e = prices.end[p.coingeckoId];
    const isCap = p.coingeckoId === squad.captain;
    const multiplier = isCap ? (squad.chip === "triple_captain" ? 3 : 2) : 1;
    if (excluded.has(p.coingeckoId) || !s || !e) {
      return { coingeckoId: p.coingeckoId, call: p.call, movePct: 0, multiplier, points: 0, capped: false, excluded: true };
    }
    const dir = p.call === "bull" ? 1 : -1;
    const movePct = ((e - s) / s) * 100;
    let effectivePct = movePct;
    const w = prices.weekend?.[p.coingeckoId];
    if (squad.chip === "weekend_warrior" && w) {
      // split the move at Saturday 00:00, both parts relative to start so they add up
      const weekdayPct = ((w - s) / s) * 100;
      const weekendPct = ((e - w) / s) * 100;
      effectivePct = weekdayPct + 2 * weekendPct;
    }
    const raw = dir * effectivePct * POINTS_PER_PCT * multiplier;
    const points = clamp(raw, -PICK_CAP, PICK_CAP);
    return {
      coingeckoId: p.coingeckoId,
      call: p.call,
      movePct: round1(movePct * 100) / 100,
      multiplier,
      points: round1(points),
      capped: Math.abs(raw) > PICK_CAP,
      excluded: false,
    };
  });
  const transferHit = opts.transferHit ?? 0;
  const total = round1(picks.reduce((a, p) => a + p.points, 0) - transferHit);
  return { picks, transferHit, total };
}

/** Number of coins swapped out vs. the previous squad. */
export function countTransfers(prev: Pick[] | null | undefined, next: Pick[]): number {
  if (!prev || prev.length === 0) return 0; // first squad is free
  const before = new Set(prev.map((p) => p.coingeckoId));
  return next.filter((p) => !before.has(p.coingeckoId)).length;
}

/** Points deducted for transfers. Free Hit = no deduction. */
export function transferCost(transfers: number, chip?: Chip | null, free = FREE_TRANSFERS): number {
  if (chip === "free_hit") return 0;
  return Math.max(0, transfers - free) * TRANSFER_HIT;
}

/** Tokens whose best pool liquidity is known and below $20K. Unknown = kept. */
export function liquidityExclusions(liq: Record<string, number | null | undefined>, min = MIN_LIQUIDITY_USD): string[] {
  return Object.entries(liq)
    .filter(([, v]) => typeof v === "number" && v < min)
    .map(([k]) => k);
}

/**
 * Credit price from last week's popularity: 30 (least picked) … 40 (most picked).
 * With no history everyone costs 33.
 */
export function creditPrices(ids: string[], pickCounts: Record<string, number>): Record<string, number> {
  const max = Math.max(0, ...ids.map((id) => pickCounts[id] ?? 0));
  const out: Record<string, number> = {};
  for (const id of ids) out[id] = max === 0 ? DEFAULT_CREDITS : 30 + Math.round((10 * (pickCounts[id] ?? 0)) / max);
  return out;
}

export type ValidationError = string;

export function validateSquad(
  squad: Squad,
  ctx: { allowed: string[]; credits: Record<string, number>; budget?: number },
): ValidationError[] {
  const errs: string[] = [];
  const ids = squad.picks.map((p) => p.coingeckoId);
  if (squad.picks.length !== SQUAD_SIZE) errs.push(`Pick exactly ${SQUAD_SIZE} companies.`);
  if (new Set(ids).size !== ids.length) errs.push("Each company can only be picked once.");
  for (const p of squad.picks) {
    if (!ctx.allowed.includes(p.coingeckoId)) errs.push(`${p.coingeckoId} is not in this gameweek's pool.`);
    if (p.call !== "bull" && p.call !== "bear") errs.push("Each pick needs a Bull or Bear call.");
  }
  if (!ids.includes(squad.captain)) errs.push("Choose a captain from your picks.");
  const cost = ids.reduce((a, id) => a + (ctx.credits[id] ?? DEFAULT_CREDITS), 0);
  if (cost > (ctx.budget ?? BUDGET)) errs.push(`Squad costs ${cost} credits; the budget is ${ctx.budget ?? BUDGET}.`);
  return errs;
}
