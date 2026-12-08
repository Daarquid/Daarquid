/**
 * Seeds demo managers (random throwaway wallets) into the running Global gameweek and Daily Sprint,
 * then triggers the hourly job so they are scored with real CoinGecko prices.
 *
 *   npm run seed -- --count 24
 *   npm run seed -- --clear        (removes all demo managers)
 *
 * Demo managers get ids like "demo-k3f9x2" (not real wallets) so they can never be paid and the leaderboard labels them "Demo".
 */
import { createClient } from "@supabase/supabase-js";
import bs58 from "bs58";
import nacl from "tweetnacl";
import { ACTIVE_TOKENS } from "../src/config/tokens";

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const APP = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const count = Number(process.argv[process.argv.indexOf("--count") + 1]) || 20;

const DAY = 86400_000;
function ids(now = Date.now()) {
  const d = new Date(now);
  const day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const monday = day - ((d.getUTCDay() + 6) % 7) * DAY;
  const ymd = (t: number) => new Date(t).toISOString().slice(0, 10);
  return [
    { id: `gw-${ymd(monday)}`, league: "global" },
    { id: `sprint-${ymd(day)}`, league: "sprint" },
  ];
}

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

async function clear() {
  const { data } = await sb.from("users").select("wallet").like("wallet", "demo-%");
  const wallets = (data ?? []).map((u) => u.wallet);
  for (let i = 0; i < wallets.length; i += 100) {
    const chunk = wallets.slice(i, i + 100);
    await sb.from("squads").delete().in("wallet", chunk);
    await sb.from("chips").delete().in("wallet", chunk);
    await sb.from("users").delete().in("wallet", chunk);
  }
  console.log(`Removed ${wallets.length} demo managers.`);
}

async function main() {
  if (process.argv.includes("--clear")) return clear();
  const rounds = ids();
  for (const r of rounds) {
    const { data } = await sb.from("rounds").select("id,credits,excluded").eq("id", r.id).maybeSingle();
    if (!data) throw new Error(`Round ${r.id} not created yet — run the hourly job once first.`);
  }
  const pool = ACTIVE_TOKENS.map((t) => t.coingeckoId);
  for (let n = 0; n < count; n++) {
    const wallet = `demo-${bs58.encode(nacl.randomBytes(5)).toLowerCase()}`;
    await sb.from("users").upsert({ wallet });
    for (const r of rounds) {
      if (r.league === "sprint" && Math.random() < 0.3) continue; // not everyone plays the Sprint
      const chosen = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
      const picks = chosen.map((id) => ({ coingeckoId: id, call: Math.random() < 0.62 ? "bull" : "bear" }));
      await sb.from("squads").upsert({
        wallet,
        round_id: r.id,
        league: r.league,
        picks,
        captain: pick(chosen),
        chip: r.league === "global" && Math.random() < 0.15 ? pick(["triple_captain", "weekend_warrior"]) : null,
        transfers: 0,
        transfer_hit: 0,
        points: 0,
      });
    }
  }
  console.log(`Seeded ${count} demo managers into ${rounds.map((r) => r.id).join(" + ")}.`);
  if (process.env.CRON_SECRET) {
    const r = await fetch(`${APP}/api/cron/snapshot`, { method: "POST", headers: { "x-cron-secret": process.env.CRON_SECRET } });
    console.log("Rescored:", (await r.json()).log?.slice(-2));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
