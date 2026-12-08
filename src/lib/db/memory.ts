import type { Chip } from "../game/scoring";
import type { LiquidityRow, PriceRow, RoundRow, SquadRow, Store, WinnerRow } from "./types";

/** In-memory store for local dev and tests (USE_MOCK_DB=1 or no Supabase keys). Lost on restart. */
type Mem = {
  users: Set<string>;
  prices: Map<string, PriceRow>;
  liq: LiquidityRow[];
  rounds: Map<string, RoundRow>;
  squads: Map<string, SquadRow>;
  chips: Map<string, { chip: Chip; round_id: string }>;
  winners: Map<string, WinnerRow>;
  purchases: unknown[];
};

const g = globalThis as unknown as { __pflMem?: Mem };
const fresh = (): Mem => ({
  users: new Set(),
  prices: new Map(),
  liq: [],
  rounds: new Map(),
  squads: new Map(),
  chips: new Map(),
  winners: new Map(),
  purchases: [],
});

export function memoryStore(reset = false): Store {
  if (!g.__pflMem || reset) g.__pflMem = fresh();
  const m = g.__pflMem;
  return {
    kind: "memory",
    async upsertUser(w) {
      m.users.add(w);
    },
    async upsertPrices(rows) {
      for (const r of rows) m.prices.set(`${r.coingecko_id}|${r.taken_at}`, r);
    },
    async getPrices(ids, from, to) {
      return [...m.prices.values()]
        .filter((r) => ids.includes(r.coingecko_id) && r.taken_at >= from && r.taken_at <= to)
        .sort((a, b) => a.taken_at.localeCompare(b.taken_at));
    },
    async latestPrices() {
      const best = new Map<string, PriceRow>();
      for (const r of m.prices.values()) {
        const b = best.get(r.coingecko_id);
        if (!b || r.taken_at > b.taken_at) best.set(r.coingecko_id, r);
      }
      return [...best.values()];
    },
    async upsertLiquidity(rows) {
      m.liq.push(...rows);
    },
    async latestLiquidity() {
      const out: Record<string, number | null> = {};
      const sorted = [...m.liq].sort((a, b) => a.taken_at.localeCompare(b.taken_at));
      for (const r of sorted) out[r.coingecko_id] = r.liquidity_usd;
      return out;
    },
    async getRound(id) {
      return m.rounds.get(id) ?? null;
    },
    async upsertRound(r) {
      m.rounds.set(r.id, { ...r, updated_at: new Date().toISOString() });
    },
    async roundsByStatus(s) {
      return [...m.rounds.values()].filter((r) => r.status === s);
    },
    async getSquad(w, id) {
      return m.squads.get(`${w}|${id}`) ?? null;
    },
    async previousSquad(w, league, before) {
      const list = [...m.squads.values()]
        .filter((s) => s.wallet === w && s.league === league)
        .map((s) => ({ s, r: m.rounds.get(s.round_id) }))
        .filter(({ r }) => r && r.starts_at < before)
        .sort((a, b) => b.r!.starts_at.localeCompare(a.r!.starts_at));
      return list[0]?.s ?? null;
    },
    async upsertSquad(s) {
      const k = `${s.wallet}|${s.round_id}`;
      const prev = m.squads.get(k);
      m.squads.set(k, { ...s, created_at: prev?.created_at ?? new Date().toISOString(), updated_at: new Date().toISOString() });
    },
    async listSquads(id) {
      return [...m.squads.values()].filter((s) => s.round_id === id);
    },
    async chipsUsed(w) {
      return [...m.chips.entries()].filter(([k]) => k.startsWith(`${w}|`)).map(([, v]) => v);
    },
    async setChip(w, chip, round) {
      for (const [k, v] of m.chips) if (k.startsWith(`${w}|`) && v.round_id === round) m.chips.delete(k);
      m.chips.set(`${w}|${chip}`, { chip, round_id: round });
    },
    async clearChip(w, round) {
      for (const [k, v] of m.chips) if (k.startsWith(`${w}|`) && v.round_id === round) m.chips.delete(k);
    },
    async listWinners() {
      return [...m.winners.values()].sort((a, b) => b.round_id.localeCompare(a.round_id) || a.rank - b.rank);
    },
    async upsertWinner(w) {
      m.winners.set(`${w.round_id}|${w.rank}`, w);
    },
    async recordPurchase(p) {
      m.purchases.push(p);
    },
  };
}
