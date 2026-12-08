import { NextResponse } from "next/server";
import { createSession, verifySignIn } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  try {
    await verifySignIn(body);
    await db().upsertUser(body.wallet);
    await createSession(body.wallet);
    return NextResponse.json({ wallet: body.wallet });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 401 });
  }
}
