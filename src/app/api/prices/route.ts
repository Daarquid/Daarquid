import { NextResponse } from "next/server";
import { ACTIVE_TOKENS } from "@/config/tokens";
import { simplePrice } from "@/lib/coingecko";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const p = await simplePrice(ACTIVE_TOKENS.map((t) => t.coingeckoId));
    return NextResponse.json({ prices: p, source: "CoinGecko" });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
