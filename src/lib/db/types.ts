import type { Chip, Pick, PickScore } from "../game/scoring";
import type { League } from "../game/time";

export type RoundStatus = "open" | "live" | "final";

export type RoundRow = {
  id: string;
  league: League;
  starts_at: string;
  ends_at: string;
  status: RoundStatus;
  credits: Record<string, number>;
  excluded: string[];
  start_prices: Record<string, number> | null;
  weekend_prices: Record<string, number> | null;
  end_prices: Record<string, number> | null;
  updated_at?: string;
};

export type SquadRow = {
  wallet: string;
  round_id: string;
  league: League;
  picks: Pick[];
  captain: string;
  chip: Chip | null;
  transfers: number;
  transfer_hit: number;
  points: number;
  breakdown: PickScore[] | null;
  created_at?: string;
  updated_at?: string;
};

export type WinnerRow = {
  round_id: string;
  rank: number;
  wallet: string;
  prize_usd: number;
  token_symbol: string;
  tx_signature: string | null;
  paid_at: string | null;
};

export type PriceRow = { coingecko_id: string; taken_at: string; price_usd: number };
export type LiquidityRow = { coingecko_id: string; taken_at: string; liquidity_usd: number | null };

export interface Store {
  kind: "supabase" | "memory";
  upsertUser(wallet: string): Promise<void>;
  upsertPrices(rows: PriceRow[]): Promise<void>;
  getPrices(ids: string[], fromIso: string, toIso: string): Promise<PriceRow[]>;
  latestPrices(): Promise<PriceRow[]>;
  upsertLiquidity(rows: LiquidityRow[]): Promise<void>;
  latestLiquidity(): Promise<Record<string, number | null>>;
  getRound(id: string): Promise<RoundRow | null>;
  upsertRound(r: RoundRow): Promise<void>;
  roundsByStatus(status: RoundStatus): Promise<RoundRow[]>;
  getSquad(wallet: string, roundId: string): Promise<SquadRow | null>;
  previousSquad(wallet: string, league: League, beforeIso: string): Promise<SquadRow | null>;
  upsertSquad(s: SquadRow): Promise<void>;
  listSquads(roundId: string): Promise<SquadRow[]>;
  chipsUsed(wallet: string): Promise<{ chip: Chip; round_id: string }[]>;
  setChip(wallet: string, chip: Chip, roundId: string): Promise<void>;
  clearChip(wallet: string, roundId: string): Promise<void>;
  listWinners(): Promise<WinnerRow[]>;
  upsertWinner(w: WinnerRow): Promise<void>;
  recordPurchase(p: { signature: string; wallet: string; usdc_amount: number; output: unknown }): Promise<void>;
}
