import "server-only";
import bs58 from "bs58";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import nacl from "tweetnacl";
import { APP_NAME } from "@/config/app";
import { env } from "./env";

const key = () => new TextEncoder().encode(env.sessionSecret);
export const SESSION_COOKIE = "pfl_session";

export function signInMessage(wallet: string, nonce: string, issuedAt: string) {
  return `Sign in to ${APP_NAME}\n\nThis only proves you own this wallet. It costs nothing and moves no funds.\n\nWallet: ${wallet}\nNonce: ${nonce}\nIssued: ${issuedAt}`;
}

/** Stateless nonce: a short-lived signed token, so no DB round-trip is needed. */
export async function issueNonce(wallet: string) {
  const nonce = bs58.encode(nacl.randomBytes(16));
  const issuedAt = new Date().toISOString();
  const token = await new SignJWT({ wallet, nonce, issuedAt })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("10m")
    .sign(key());
  return { nonce, issuedAt, token, message: signInMessage(wallet, nonce, issuedAt) };
}

export async function verifySignIn(input: { wallet: string; token: string; signature: string }) {
  const { payload } = await jwtVerify(input.token, key());
  if (payload.wallet !== input.wallet) throw new Error("Wallet mismatch");
  const msg = signInMessage(input.wallet, String(payload.nonce), String(payload.issuedAt));
  const ok = nacl.sign.detached.verify(
    new TextEncoder().encode(msg),
    bs58.decode(input.signature),
    bs58.decode(input.wallet),
  );
  if (!ok) throw new Error("Bad signature");
  return true;
}

export async function createSession(wallet: string) {
  const jwt = await new SignJWT({ wallet })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("30d")
    .sign(key());
  (await cookies()).set(SESSION_COOKIE, jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function sessionWallet(): Promise<string | null> {
  const c = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!c) return null;
  try {
    const { payload } = await jwtVerify(c, key());
    return typeof payload.wallet === "string" ? payload.wallet : null;
  } catch {
    return null;
  }
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
