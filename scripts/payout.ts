/**
 * Weekly prize payout — runs ONLY on your own computer. Never deployed.
 *
 *   npm run payout -- --round gw-2026-12-07            (dry run: shows what would be sent)
 *   npm run payout -- --round gw-2026-12-07 --send     (really sends)
 *
 * Needs in .env.local:
 *   TREASURY_KEYPAIR_PATH=/full/path/to/treasury-keypair.json   (file YOU create; never share or commit it)
 *   SOLANA_RPC_URL, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, COINGECKO_API_KEY
 * Optional: PRIZES_USD=50,25,10   PRIZE_TOKEN=openai-prestocks-2
 */
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedWithTransferHookInstruction,
  getAssociatedTokenAddressSync,
  TOKEN_2022_PROGRAM_ID,
} from "@solana/spl-token";
import { Connection, Keypair, PublicKey, sendAndConfirmTransaction, Transaction } from "@solana/web3.js";
import { TOKENS } from "../src/config/tokens";
import { effectiveMultiplier, type ScaledConfig } from "../src/lib/solana/multiplier";

const arg = (k: string) => {
  const i = process.argv.indexOf(k);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const SEND = process.argv.includes("--send");

async function main() {
  const roundId = arg("--round");
  if (!roundId) throw new Error("Pass --round gw-YYYY-MM-DD (a finished gameweek).");
  const prizes = (process.env.PRIZES_USD ?? "50,25,10").split(",").map(Number);
  const token = TOKENS.find((t) => t.coingeckoId === (process.env.PRIZE_TOKEN ?? "openai-prestocks-2"))!;
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const conn = new Connection(process.env.SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com", "confirmed");

  const { data: round } = await sb.from("rounds").select("*").eq("id", roundId).maybeSingle();
  if (!round) throw new Error(`Round ${roundId} not found.`);
  if (round.status !== "final") throw new Error(`Round ${roundId} is "${round.status}", not final yet. Wait until it has ended and the hourly job has run.`);
  const { data: squads } = await sb.from("squads").select("wallet,points,created_at").eq("round_id", roundId).not("wallet", "like", "demo-%").order("points", { ascending: false }).order("created_at", { ascending: true }).limit(prizes.length);
  if (!squads?.length) throw new Error("No squads in that round.");

  // Price (CoinGecko) and live multiplier (on-chain) → raw token amount
  const cgUrl = process.env.COINGECKO_API_KEY
    ? `https://api.coingecko.com/api/v3/simple/price?ids=${token.coingeckoId}&vs_currencies=usd&x_cg_demo_api_key=${process.env.COINGECKO_API_KEY}`
    : `https://api.coingecko.com/api/v3/simple/price?ids=${token.coingeckoId}&vs_currencies=usd`;
  const price = (await (await fetch(cgUrl)).json())[token.coingeckoId].usd as number;
  const mintInfo = await conn.getParsedAccountInfo(new PublicKey(token.mint));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const exts = (mintInfo.value?.data as any)?.parsed?.info?.extensions ?? [];
  const scaled = exts.find((e: { extension: string }) => e.extension === "scaledUiAmountConfig")?.state as ScaledConfig | undefined;
  const mult = effectiveMultiplier(scaled);

  console.log(`\nRound ${roundId} · prize token ${token.name} @ $${price} (CoinGecko) · on-chain multiplier ×${mult}`);
  console.log(SEND ? "MODE: SENDING FOR REAL\n" : "MODE: dry run (add --send to pay)\n");

  let treasury: Keypair | null = null;
  if (SEND) {
    const p = process.env.TREASURY_KEYPAIR_PATH;
    if (!p || !fs.existsSync(p)) throw new Error("Set TREASURY_KEYPAIR_PATH in .env.local to your treasury keypair file.");
    treasury = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(p, "utf8"))));
    console.log(`Treasury: ${treasury.publicKey.toBase58()}`);
  }

  for (let i = 0; i < squads.length; i++) {
    const w = squads[i];
    const usd = prizes[i];
    const uiAmount = usd / price;
    const raw = BigInt(Math.floor((uiAmount / mult) * 10 ** token.decimals));
    console.log(`#${i + 1} ${w.wallet}  ${w.points} pts  → $${usd} = ${uiAmount.toFixed(6)} ${token.symbol} (raw ${raw})`);
    if (!SEND || !treasury) continue;

    const mint = new PublicKey(token.mint);
    const to = new PublicKey(w.wallet);
    const fromAta = getAssociatedTokenAddressSync(mint, treasury.publicKey, false, TOKEN_2022_PROGRAM_ID);
    const toAta = getAssociatedTokenAddressSync(mint, to, false, TOKEN_2022_PROGRAM_ID);
    const tx = new Transaction().add(
      createAssociatedTokenAccountIdempotentInstruction(treasury.publicKey, toAta, to, mint, TOKEN_2022_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID),
      await createTransferCheckedWithTransferHookInstruction(conn, fromAta, mint, toAta, treasury.publicKey, raw, token.decimals, [], "confirmed", TOKEN_2022_PROGRAM_ID),
    );
    const sig = await sendAndConfirmTransaction(conn, tx, [treasury]);
    console.log(`   paid: https://solscan.io/tx/${sig}`);
    await sb.from("winners").upsert({ round_id: roundId, rank: i + 1, wallet: w.wallet, prize_usd: usd, token_symbol: token.symbol, tx_signature: sig, paid_at: new Date().toISOString() }, { onConflict: "round_id,rank" });
  }
  console.log("\nDone.");
}

main().catch((e) => {
  console.error("\n✗", e.message);
  process.exit(1);
});
