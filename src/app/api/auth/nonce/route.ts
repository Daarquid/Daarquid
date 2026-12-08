import { NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { issueNonce } from "@/lib/auth";

export async function POST(req: Request) {
  const { wallet } = await req.json().catch(() => ({}));
  try {
    new PublicKey(wallet);
  } catch {
    return NextResponse.json({ error: "Invalid wallet" }, { status: 400 });
  }
  const n = await issueNonce(wallet);
  return NextResponse.json({ message: n.message, token: n.token });
}
