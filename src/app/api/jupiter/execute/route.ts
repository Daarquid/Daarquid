import { NextResponse } from "next/server";
import { sessionWallet } from "@/lib/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const wallet = await sessionWallet();
  if (!wallet) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (!env.jupiterKey) return NextResponse.json({ error: "Missing Jupiter key" }, { status: 503 });
  const { signedTransaction, requestId, usdcAmount, outputMint } = await req.json();
  if (typeof signedTransaction !== "string" || typeof requestId !== "string")
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const r = await fetch("https://api.jup.ag/swap/v2/execute", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": env.jupiterKey },
    body: JSON.stringify({ signedTransaction, requestId }),
    cache: "no-store",
  });
  const j = await r.json().catch(() => ({ status: "Failed", error: "Bad response from Jupiter" }));
  if (j.status === "Success" && j.signature) {
    await db()
      .recordPurchase({ signature: j.signature, wallet, usdc_amount: Number(usdcAmount ?? 0) / 1e6, output: { outputMint, ...j } })
      .catch(() => {});
  }
  return NextResponse.json(j, { status: r.ok ? 200 : r.status });
}
