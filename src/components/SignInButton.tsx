"use client";
import { useAuth } from "./AuthProvider";

export const short = (w: string) => (w.startsWith("demo-") ? `Demo · ${w.slice(5, 9)}` : `${w.slice(0, 4)}…${w.slice(-4)}`);

export function SignInButton({ big = false }: { big?: boolean }) {
  const { wallet, ready, busy, error, hasWallet, signIn, signOut } = useAuth();
  const cls = big
    ? "h-12 px-6 bg-ink text-white text-[15px] font-medium w-full sm:w-auto"
    : "h-10 px-4 bg-ink text-white text-[14px] font-medium";
  if (!ready) return <span className={`${cls} inline-flex items-center opacity-40`}>…</span>;
  if (wallet)
    return (
      <button onClick={signOut} className={`${big ? cls : "h-10 px-3 border border-ink text-[14px]"}`} title="Sign out">
        {short(wallet)}
      </button>
    );
  return (
    <div className={big ? "flex flex-col gap-2" : ""}>
      <button onClick={signIn} disabled={busy} className={`${cls} disabled:opacity-50`}>
        {busy ? "Check your wallet…" : hasWallet ? "Connect & sign in" : "Open in Phantom"}
      </button>
      {error && big && <p className="text-[13px] text-bear">{error}</p>}
    </div>
  );
}
