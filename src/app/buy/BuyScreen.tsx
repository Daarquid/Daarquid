"use client";
import { VersionedTransaction } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { SignInButton } from "@/components/SignInButton";
import { Logo, Note, PageTitle, PricesByCG, usd, useJson } from "@/components/common";
import { NumberTicker } from "@/components/ui/number-ticker";
import { TOKENS } from "@/config/tokens";

type Call = "bull" | "bear";
type Squad = { picks: { coingeckoId: string; call: Call }[]; captain: string };
type SquadResp = { open: { squad: Squad | null }; live: { squad: Squad | null } };
type Holding = { id: string; name: string; amount: number; multiplier: number; usd: number | null; ngn: number | null };
type Bal = { holdings: Holding[]; total: { usd: number; ngn: number }; funds?: { usdc: number; sol: number } };
type Step = { id: string; name: string; state: "waiting" | "quoting" | "signing" | "sending" | "done" | "failed"; sig?: string; note?: string };

const MIN = 2;
const MAX = 100;
const b64ToBytes = (b: string) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
const bytesToB64 = (u: Uint8Array) => btoa(Array.from(u, (c) => String.fromCharCode(c)).join(""));

export function BuyScreen() {
  const { wallet: session, signIn } = useAuth();
  const { connected, publicKey, signTransaction } = useWallet();
  const sq = useJson<SquadResp>(session ? "/api/squad?league=global" : null, [session]);
  const [fundsTick, setFundsTick] = useState(0);
  const fundsRes = useJson<Bal>(session ? `/api/balances?wallet=${session}` : null, [session, fundsTick]);
  const funds = fundsRes.data?.funds;
  const squad = sq.data?.live.squad ?? sq.data?.open.squad ?? null;
  const bulls = useMemo(
    () => (squad?.picks ?? []).filter((p) => p.call === "bull").map((p) => TOKENS.find((t) => t.coingeckoId === p.coingeckoId)!).filter(Boolean),
    [squad],
  );
  const [amount, setAmount] = useState("2");
  const [adult, setAdult] = useState(false);
  const [notUS, setNotUS] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [running, setRunning] = useState(false);
  const [bal, setBal] = useState<Bal | null>(null);

  const amt = Number(amount);
  const valid = Number.isFinite(amt) && amt >= MIN && amt <= MAX;
  const each = bulls.length ? Math.floor((amt / bulls.length) * 1e6) / 1e6 : 0;
  const MIN_SOL = 0.02;
  const noUsdc = !!funds && funds.usdc < amt;
  const noSol = !!funds && funds.sol < MIN_SOL;
  const wrongWallet = connected && publicKey && session && publicKey.toBase58() !== session;

  const upd = (id: string, s: Partial<Step>) => setSteps((all) => all.map((x) => (x.id === id ? { ...x, ...s } : x)));

  async function buy() {
    if (!signTransaction || !publicKey) return;
    setRunning(true);
    setBal(null);
    const plan: Step[] = bulls.map((t) => ({ id: t.coingeckoId, name: t.name, state: "waiting" }));
    setSteps(plan);
    for (const t of bulls) {
      try {
        upd(t.coingeckoId, { state: "quoting" });
        const raw = Math.floor(each * 1e6);
        const o = await fetch(`/api/jupiter/order?outputMint=${t.mint}&amount=${raw}`).then((r) => r.json());
        if (!o.transaction) throw new Error(o.errorMessage ?? o.error ?? "No route found");
        upd(t.coingeckoId, { state: "signing" });
        const tx = VersionedTransaction.deserialize(b64ToBytes(o.transaction));
        const signed = await signTransaction(tx);
        upd(t.coingeckoId, { state: "sending" });
        const ex = await fetch("/api/jupiter/execute", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ signedTransaction: bytesToB64(signed.serialize()), requestId: o.requestId, usdcAmount: raw, outputMint: t.mint }),
        }).then((r) => r.json());
        if (ex.status !== "Success") throw new Error(ex.error ?? `Swap failed (code ${ex.code})`);
        upd(t.coingeckoId, { state: "done", sig: ex.signature });
      } catch (e) {
        upd(t.coingeckoId, { state: "failed", note: (e as Error).message });
      }
    }
    setRunning(false);
    // live value, scaled by each token's on-chain multiplier, priced by CoinGecko
    setTimeout(async () => {
      const b = await fetch(`/api/balances?wallet=${publicKey.toBase58()}`).then((r) => r.json());
      if (!b.error) setBal(b);
      setFundsTick((n) => n + 1);
    }, 2500);
  }

  return (
    <div className="fade-in">
      <PageTitle title="Buy my squad" sub="One tap buys your Bull picks as real PreStocks tokens through Jupiter, split equally." />
      {!session ? (
        <div className="card p-4 flex flex-col gap-3">
          <p className="text-[14px]">Sign in first.</p>
          <SignInButton big />
        </div>
      ) : !squad ? (
        <p className="text-[14px]">
          You have no squad yet. <Link className="underline" href="/pick">Pick one</Link>.
        </p>
      ) : bulls.length === 0 ? (
        <p className="text-[14px]">Your squad has no Bull picks, so there&apos;s nothing to buy. Bear calls can&apos;t be bought.</p>
      ) : (
        <div className="grid gap-x-10 lg:grid-cols-2 lg:items-start">
          <div>
          <ul className="stagger grid gap-2">
            {bulls.map((t) => (
              <li key={t.coingeckoId} className="card flex items-center justify-between px-4 py-3">
                <span className="flex items-center gap-3 font-serif text-[24px] leading-none">
                  <Logo id={t.coingeckoId} size={32} />
                  {t.name}
                </span>
                <span className="num text-[15px]">{valid ? usd(each) : "—"} USDC</span>
              </li>
            ))}
          </ul>
          <label className="block mt-5 text-[14px]" htmlFor="amt">
            Total to spend (USDC, ${MIN}–${MAX})
          </label>
          <input
            id="amt"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
            className="mt-1 h-12 w-full rounded-2xl border border-ink px-4 text-[16px] num"
          />
          {!valid && <p className="mt-1 text-[13px] text-neg">Enter between ${MIN} and ${MAX}.</p>}
          <p className="mt-2 text-[13px] text-muted">
            Includes a small app fee (0.5%) collected through Jupiter. You need a little SOL for network fees.
          </p>

          <div className="mt-5 grid gap-3 card p-4">
            <label className="flex gap-3 items-start text-[14px]">
              <input type="checkbox" className="mt-1 size-5 accent-ink" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
              <span>I am 18 or older.</span>
            </label>
            <label className="flex gap-3 items-start text-[14px]">
              <input type="checkbox" className="mt-1 size-5 accent-ink" checked={notUS} onChange={(e) => setNotUS(e.target.checked)} />
              <span>I am not a US person and buying these tokens is legal where I live. I understand this is not financial advice and I can lose money.</span>
            </label>
          </div>

          {funds && (
            <p className="mt-4 text-[14px] num">
              In your wallet: <b>{funds.usdc.toFixed(2)} USDC</b> · <b>{funds.sol.toFixed(3)} SOL</b>
            </p>
          )}
          {noUsdc && valid && (
            <p className="mt-1 text-[13px] text-neg">
              Not enough USDC. Add at least {usd(amt - funds!.usdc)} USDC (on Solana) to this wallet, then come back.
            </p>
          )}
          {noSol && <p className="mt-1 text-[13px] text-neg">Add about {MIN_SOL} SOL to this wallet to pay network fees.</p>}
          {wrongWallet && <p className="mt-3 text-[13px] text-neg">Your wallet switched accounts. Sign in again with this wallet.</p>}
          {!connected ? (
            <button onClick={signIn} className="mt-4 h-12 w-full pill bg-ink text-paper font-medium">Connect wallet</button>
          ) : (
            <button
              onClick={buy}
              disabled={!valid || !adult || !notUS || running || !!wrongWallet || noUsdc || noSol}
              className="mt-4 h-12 w-full pill bg-ink text-paper font-medium disabled:opacity-35"
            >
              {running ? "Buying…" : `Buy for ${valid ? usd(amt) : "—"} USDC`}
            </button>
          )}

          </div>
          <div className="lg:sticky lg:top-24">
          {steps.length > 0 && (
            <ul className="mt-5">
              {steps.map((s) => (
                <li key={s.id} className="py-3 border-b border-rule text-[14px] flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2"><Logo id={s.id} size={24} />{s.name}</span>
                  <span className={s.state === "failed" ? "text-neg" : s.state === "done" ? "text-ink" : "text-muted"}>
                    {s.state === "done" && s.sig ? (
                      <a href={`https://solscan.io/tx/${s.sig}`} target="_blank" rel="noreferrer" className="underline">Bought ↗</a>
                    ) : s.state === "failed" ? (
                      `Failed: ${s.note}`
                    ) : (
                      ({ waiting: "Waiting", quoting: "Getting best price…", signing: "Approve in wallet", sending: "Sending…" } as Record<string, string>)[s.state]
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {bal && (
            <section className="mt-6 bg-ink text-paper p-6 rounded-[20px]">
              <p className="eyebrow !text-inv-muted">Your squad value · live</p>
              <p className="font-serif text-[56px] leading-none mt-1">
                <NumberTicker value={bal.total.usd} prefix="$" decimals={2} />
              </p>
              <p className="text-[16px] mt-1">
                <NumberTicker value={bal.total.ngn} prefix="₦" delay={0.2} />
              </p>
              <ul className="mt-3 text-[13px]">
                {bal.holdings.map((h) => (
                  <li key={h.id} className="flex justify-between py-1">
                    <span>
                      {h.name} · {h.amount.toFixed(6)}
                      {h.multiplier !== 1 && <span className="text-inv-muted"> (×{h.multiplier} split-adjusted)</span>}
                    </span>
                    <span className="num">{usd(h.usd)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[12px] text-inv-muted">Prices by CoinGecko</p>
            </section>
          )}
          <div className="mt-6">
            <Note>
              Swaps run on Solana mainnet through Jupiter. Your wallet asks you to approve each one; nothing moves without your
              approval. Tokens land in your own wallet.
            </Note>
          </div>
          <div className="mt-2 flex justify-end">
            <PricesByCG />
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
