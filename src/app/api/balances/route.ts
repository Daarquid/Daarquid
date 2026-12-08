import { NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { TOKENS } from "@/config/tokens";
import { simplePrice } from "@/lib/coingecko";
import { prestockBalances, walletFunds } from "@/lib/solana/rpc";

export const dynamic = "force-dynamic";

/** Wallet's PreStocks holdings, scaled by each mint's live multiplier, valued in USD and NGN (CoinGecko). */
export async function GET(req: Request) {
  const wallet = new URL(req.url).searchParams.get("wallet") ?? "";
  try {
    new PublicKey(wallet);
  } catch {
    return NextResponse.json({ error: "Invalid wallet" }, { status: 400 });
  }
  try {
    const [bals, prices, funds] = await Promise.all([prestockBalances(wallet), simplePrice(TOKENS.map((t) => t.coingeckoId)), walletFunds(wallet)]);
    const holdings = TOKENS.filter((t) => bals[t.mint] && bals[t.mint].ui > 0).map((t) => {
      const b = bals[t.mint];
      const p = prices[t.coingeckoId] ?? {};
      return {
        id: t.coingeckoId,
        name: t.name,
        mint: t.mint,
        amount: b.ui,
        multiplier: b.multiplier,
        usd: p.usd ? b.ui * p.usd : null,
        ngn: p.ngn ? b.ui * p.ngn : null,
      };
    });
    const total = {
      usd: holdings.reduce((a, h) => a + (h.usd ?? 0), 0),
      ngn: holdings.reduce((a, h) => a + (h.ngn ?? 0), 0),
    };
    return NextResponse.json({ holdings, total, funds, source: "CoinGecko" });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
