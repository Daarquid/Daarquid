import "server-only";
import { TOKENS } from "@/config/tokens";
import { env } from "../env";
import { effectiveMultiplier, rawToUi, type ScaledConfig } from "./multiplier";

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(env.rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    cache: "no-store",
  });
  const j = await res.json();
  if (j.error) throw new Error(`RPC ${method}: ${j.error.message}`);
  return j.result as T;
}

type Ext = { extension: string; state?: unknown };
type ParsedMint = { value: { data: { parsed: { info: { decimals: number; extensions?: Ext[] } } } } | null };

const multCache = new Map<string, { at: number; v: number }>();

/** Live multiplier for a mint (cached 10 min). 1 if the mint has no scaledUiAmount extension. */
export async function mintMultiplier(mint: string): Promise<number> {
  const c = multCache.get(mint);
  if (c && Date.now() - c.at < 600_000) return c.v;
  const r = await rpc<ParsedMint>("getAccountInfo", [mint, { encoding: "jsonParsed" }]);
  const ext = r.value?.data.parsed.info.extensions?.find((e) => e.extension === "scaledUiAmountConfig");
  const v = effectiveMultiplier(ext?.state as ScaledConfig | undefined);
  multCache.set(mint, { at: Date.now(), v });
  return v;
}

export async function allMultipliers(): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const t of TOKENS) {
    try {
      out[t.mint] = await mintMultiplier(t.mint);
    } catch {
      out[t.mint] = 1;
    }
  }
  return out;
}

type TokenAccounts = {
  value: { account: { data: { parsed: { info: { mint: string; tokenAmount: { amount: string; decimals: number } } } } } }[];
};

const TOKEN_2022 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const TOKEN_LEGACY = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";

/** PreStocks balances for a wallet, with raw amounts scaled by the live multiplier. */
export async function prestockBalances(owner: string) {
  const mints = new Set(TOKENS.map((t) => t.mint));
  const out: Record<string, { raw: string; ui: number; multiplier: number }> = {};
  for (const program of [TOKEN_2022, TOKEN_LEGACY]) {
    const r = await rpc<TokenAccounts>("getTokenAccountsByOwner", [owner, { programId: program }, { encoding: "jsonParsed" }]);
    for (const a of r.value) {
      const info = a.account.data.parsed.info;
      if (!mints.has(info.mint)) continue;
      const m = await mintMultiplier(info.mint);
      const prev = out[info.mint];
      const raw = (BigInt(prev?.raw ?? "0") + BigInt(info.tokenAmount.amount)).toString();
      out[info.mint] = { raw, ui: rawToUi(raw, info.tokenAmount.decimals, m), multiplier: m };
    }
  }
  return out;
}

const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

/** Spendable USDC and SOL for a wallet (to check before buying). */
export async function walletFunds(owner: string) {
  const [sol, usdc] = await Promise.all([
    rpc<{ value: number }>("getBalance", [owner]),
    rpc<TokenAccounts>("getTokenAccountsByOwner", [owner, { mint: USDC }, { encoding: "jsonParsed" }]),
  ]);
  const usdcRaw = usdc.value.reduce((a, x) => a + Number(x.account.data.parsed.info.tokenAmount.amount), 0);
  return { sol: sol.value / 1e9, usdc: usdcRaw / 1e6 };
}
