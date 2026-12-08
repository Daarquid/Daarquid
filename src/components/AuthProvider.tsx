"use client";
import bs58 from "bs58";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { WalletReadyState } from "@solana/wallet-adapter-base";
import { useWallet } from "@solana/wallet-adapter-react";

type Auth = {
  wallet: string | null; // signed-in wallet (server session)
  ready: boolean;
  busy: boolean;
  error: string | null;
  hasWallet: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<Auth | null>(null);
export const useAuth = () => useContext(Ctx)!;

/** Deep link that opens this page inside Phantom's in-app browser. */
export function phantomBrowseLink() {
  if (typeof window === "undefined") return "#";
  const url = encodeURIComponent(window.location.href);
  const ref = encodeURIComponent(window.location.origin);
  return `https://phantom.app/ul/browse/${url}?ref=${ref}`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { wallets, wallet, select, connect, connected, publicKey, signMessage, disconnect } = useWallet();
  const [session, setSession] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingSign = useRef(false);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((j) => setSession(j.wallet ?? null))
      .finally(() => setReady(true));
  }, []);

  const installed = wallets.filter((w) => w.readyState === WalletReadyState.Installed);
  const hasWallet = installed.length > 0;

  const doSign = useCallback(async () => {
    if (!publicKey || !signMessage) return;
    const addr = publicKey.toBase58();
    const n = await fetch("/api/auth/nonce", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ wallet: addr }),
    }).then((r) => r.json());
    const sig = await signMessage(new TextEncoder().encode(n.message));
    const v = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ wallet: addr, token: n.token, signature: bs58.encode(sig) }),
    });
    if (!v.ok) throw new Error((await v.json()).error ?? "Sign-in failed");
    setSession(addr);
  }, [publicKey, signMessage]);

  // After connect finishes, continue with the signature step.
  useEffect(() => {
    if (connected && pendingSign.current) {
      pendingSign.current = false;
      doSign()
        .catch((e) => setError(e.message ?? "Sign-in cancelled"))
        .finally(() => setBusy(false));
    }
  }, [connected, doSign]);

  const signIn = useCallback(async () => {
    setError(null);
    setBusy(true);
    try {
      if (connected) {
        await doSign();
        setBusy(false);
        return;
      }
      const target = installed.find((w) => w.adapter.name === "Phantom") ?? installed[0];
      if (!target) {
        window.location.href = phantomBrowseLink();
        setBusy(false);
        return;
      }
      pendingSign.current = true;
      if (wallet?.adapter.name !== target.adapter.name) select(target.adapter.name);
      else await connect();
    } catch (e) {
      pendingSign.current = false;
      setError((e as Error).message ?? "Could not connect");
      setBusy(false);
    }
  }, [connected, doSign, installed, select, wallet, connect]);

  // `select` triggers autoConnect; if it doesn't, connect explicitly.
  useEffect(() => {
    if (pendingSign.current && wallet && !connected) connect().catch(() => {});
  }, [wallet, connected, connect]);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setSession(null);
    await disconnect().catch(() => {});
  }, [disconnect]);

  return (
    <Ctx.Provider value={{ wallet: session, ready, busy, error, hasWallet, signIn, signOut }}>{children}</Ctx.Provider>
  );
}
