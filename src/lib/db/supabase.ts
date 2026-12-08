import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "../env";
import type { Store } from "./types";

let client: SupabaseClient | null = null;
const sb = () =>
  (client ??= createClient(env.supabaseUrl, env.supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  }));

function check<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(`Supabase: ${r.error.message}`);
  return r.data;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function many<T = any>(r: { data: unknown; error: { message: string } | null }): T[] {
  if (r.error) throw new Error(`Supabase: ${r.error.message}`);
  return (r.data ?? []) as T[];
}

/** Server-only store backed by Supabase Postgres (service role; RLS blocks the public anon key). */
export function supabaseStore(): Store {
  return {
    kind: "supabase",
    async upsertUser(wallet) {
      check(await sb().from("users").upsert({ wallet }, { onConflict: "wallet", ignoreDuplicates: true }));
    },
    async upsertPrices(rows) {
      if (rows.length) check(await sb().from("price_snapshots").upsert(rows, { onConflict: "coingecko_id,taken_at" }));
    },
    async getPrices(ids, from, to) {
      return many(
        await sb()
          .from("price_snapshots")
          .select("coingecko_id,taken_at,price_usd")
          .in("coingecko_id", ids)
          .gte("taken_at", from)
          .lte("taken_at", to)
          .order("taken_at", { ascending: true })
          .limit(5000),
      );
    },
    async latestPrices() {
      return many(await sb().from("latest_prices").select("coingecko_id,taken_at,price_usd"));
    },
    async upsertLiquidity(rows) {
      if (rows.length) check(await sb().from("liquidity_snapshots").upsert(rows, { onConflict: "coingecko_id,taken_at" }));
    },
    async latestLiquidity() {
      const rows = many(await sb().from("latest_liquidity").select("coingecko_id,liquidity_usd"));
      return Object.fromEntries(rows.map((r: { coingecko_id: string; liquidity_usd: number | null }) => [r.coingecko_id, r.liquidity_usd]));
    },
    async getRound(id) {
      return check(await sb().from("rounds").select("*").eq("id", id).maybeSingle());
    },
    async upsertRound(r) {
      check(await sb().from("rounds").upsert({ ...r, updated_at: new Date().toISOString() }));
    },
    async roundsByStatus(status) {
      return many(await sb().from("rounds").select("*").eq("status", status));
    },
    async getSquad(wallet, roundId) {
      return check(await sb().from("squads").select("*").eq("wallet", wallet).eq("round_id", roundId).maybeSingle());
    },
    async previousSquad(wallet, league, beforeIso) {
      const rows = many(
        await sb()
          .from("squads")
          .select("*, rounds!inner(starts_at)")
          .eq("wallet", wallet)
          .eq("league", league)
          .lt("rounds.starts_at", beforeIso)
          .order("round_id", { ascending: false })
          .limit(1),
      );
      if (!rows[0]) return null;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { rounds, ...squad } = rows[0];
      return squad;
    },
    async upsertSquad(s) {
      check(await sb().from("squads").upsert({ ...s, updated_at: new Date().toISOString() }, { onConflict: "wallet,round_id" }));
    },
    async listSquads(roundId) {
      return many(await sb().from("squads").select("*").eq("round_id", roundId).limit(10000));
    },
    async chipsUsed(wallet) {
      return many(await sb().from("chips").select("chip,round_id").eq("wallet", wallet));
    },
    async setChip(wallet, chip, roundId) {
      check(await sb().from("chips").delete().eq("wallet", wallet).eq("round_id", roundId));
      check(await sb().from("chips").insert({ wallet, chip, round_id: roundId }));
    },
    async clearChip(wallet, roundId) {
      check(await sb().from("chips").delete().eq("wallet", wallet).eq("round_id", roundId));
    },
    async listWinners() {
      return many(
        await sb().from("winners").select("*").order("round_id", { ascending: false }).order("rank", { ascending: true }),
      );
    },
    async upsertWinner(w) {
      check(await sb().from("winners").upsert(w, { onConflict: "round_id,rank" }));
    },
    async recordPurchase(p) {
      check(await sb().from("purchases").upsert(p, { onConflict: "signature", ignoreDuplicates: true }));
    },
  };
}
