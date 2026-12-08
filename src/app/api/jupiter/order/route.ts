import { NextResponse } from "next/server";
import { TOKENS, USDC_MINT } from "@/config/tokens";
import { sessionWallet } from "@/lib/auth";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";
const JUP = "https://api.jup.ag/swap/v2";

/** Proxies Jupiter Swap API V2 /order so the API key stays server-side. USDC → PreStocks only. */
export async function GET(req: Request) {
  const wallet = await sessionWallet();
  if (!wallet) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (!env.jupiterKey) return NextResponse.json({ error: "Buying is not switched on yet (missing Jupiter key)." }, { status: 503 });
  const sp = new URL(req.url).searchParams;
  const outputMint = sp.get("outputMint") ?? "";
  const amount = Number(sp.get("amount") ?? 0); // USDC base units (6 dp)
  if (!TOKENS.some((t) => t.mint === outputMint && !t.is_public)) return NextResponse.json({ error: "Unknown token" }, { status: 400 });
  if (!(amount >= 500_000 && amount <= 100_000_000)) return NextResponse.json({ error: "Amount out of range" }, { status: 400 });
  const params = new URLSearchParams({ inputMint: USDC_MINT, outputMint, amount: String(Math.floor(amount)), taker: wallet });
  if (env.jupiterReferralAccount) {
    params.set("referralAccount", env.jupiterReferralAccount);
    params.set("referralFee", String(Math.min(255, Math.max(50, env.jupiterReferralFeeBps))));
  }
  const r = await fetch(`${JUP}/order?${params}`, { headers: { "x-api-key": env.jupiterKey }, cache: "no-store" });
  const j = await r.json().catch(() => ({ error: "Bad response from Jupiter" }));
  return NextResponse.json(j, { status: r.ok ? 200 : r.status });
}
