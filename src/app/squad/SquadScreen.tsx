"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/AuthProvider";
import { SignInButton } from "@/components/SignInButton";
import { Countdown, LiveBadge, Logo, Note, PageTitle, PointsChip, PricesByCG, Tabs, pct, usd, useJson } from "@/components/common";
import { NumberTicker } from "@/components/ui/number-ticker";
import { TOKENS } from "@/config/tokens";

type Call = "bull" | "bear";
type PickScore = { coingeckoId: string; call: Call; movePct: number; multiplier: number; points: number; capped: boolean; excluded: boolean };
type Squad = { picks: { coingeckoId: string; call: Call }[]; captain: string; chip: string | null; points: number; transfer_hit: number; breakdown: PickScore[] | null };
type Resp = {
  open: { round: { id: string; startsAt: string; endsAt: string }; squad: Squad | null };
  live: { round: { id: string; startsAt: string; endsAt: string; startPrices: Record<string, number> | null; excluded: string[] }; squad: Squad | null; prices: Record<string, number> };
};

const nameOf = (id: string) => TOKENS.find((t) => t.coingeckoId === id)?.name ?? id;
const CHIP_NAME: Record<string, string> = { triple_captain: "Triple Captain", weekend_warrior: "Weekend Warrior", free_hit: "Free Hit" };

export function SquadScreen() {
  const sp = useSearchParams();
  const router = useRouter();
  const league = sp.get("league") === "sprint" ? "sprint" : "global";
  const { wallet, ready } = useAuth();
  const q = useJson<Resp>(wallet ? `/api/squad?league=${league}` : null, [wallet]);

  // refresh every 5 minutes while open (points update hourly; live view uses latest CoinGecko price)
  useEffect(() => {
    const i = setInterval(() => q.reload(), 5 * 60_000);
    return () => clearInterval(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const live = q.data?.live;
  const open = q.data?.open;
  return (
    <div className="fade-in">
      <PageTitle title="My squad" sub="Points update every hour from CoinGecko prices." />
      <div className="lg:max-w-md">
      <Tabs
        value={league}
        onChange={(v) => router.replace(`/squad?league=${v}`)}
        options={[
          { value: "global", label: "Global · weekly" },
          { value: "sprint", label: "Daily Sprint" },
        ]}
      />
      </div>
      {ready && !wallet && (
        <div className="mt-4 card p-4 flex flex-col gap-3">
          <p className="text-[14px]">Sign in to see your squad.</p>
          <SignInButton big />
        </div>
      )}
      {q.error && <p className="mt-4 text-neg text-[14px]">{q.error}</p>}

      <div className="grid gap-x-10 lg:grid-cols-[1.6fr_1fr] lg:items-start">
      {live && (
        <section className="mt-6">
          <div className="bg-ink text-paper p-6 rounded-[20px]">
            <div className="flex items-center justify-between text-inv-muted">
              <LiveBadge label={league === "global" ? "Gameweek live" : "Sprint live"} />
              {live.squad?.chip && <span className="captain-badge !bg-paper !text-captain">{CHIP_NAME[live.squad.chip]}</span>}
            </div>
            {live.squad ? (
              <>
                <p className="eyebrow !text-inv-muted mt-5">Live score</p>
                <p className="font-serif text-[72px] leading-none mt-1">
                  <NumberTicker value={live.squad.points} decimals={Number.isInteger(live.squad.points) ? 0 : 1} />
                  <span className="text-[22px] font-sans text-inv-muted ml-2">pts</span>
                </p>
              </>
            ) : null}
            <p className="mt-4 text-[13px] text-inv-muted">
              Ends in <Countdown to={live.round.endsAt} className="text-paper font-semibold" />
            </p>
          </div>
          {!live.squad ? (
            <p className="mt-4 text-[14px] text-muted">
              You have no squad in the round that&apos;s running now. Squads lock at the start of each round, so pick for the next one.
            </p>
          ) : !live.round.startPrices ? (
            <p className="mt-4 text-[14px] text-muted">Locked. Start prices are being calculated; scores appear within the hour.</p>
          ) : (
            <ul className="stagger mt-3 grid gap-3">
              {(live.squad.breakdown ?? []).map((p) => (
                <li key={p.coingeckoId} className="card p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-3 font-serif text-[28px] leading-none min-w-0">
                      <Logo id={p.coingeckoId} size={38} />
                      <span className="truncate">{nameOf(p.coingeckoId)}</span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      {p.coingeckoId === live.squad!.captain && <span className="captain-badge">C ×{p.multiplier}</span>}
                      <PointsChip value={p.points} className="text-[16px]" />
                    </span>
                  </div>
                  <div className="mt-1 flex justify-between text-[13px] text-muted">
                    <span>
                      {p.call === "bull" ? "Bull ↑" : "Bear ↓"} · moved {pct(p.movePct)}
                      {p.capped && " · capped"}
                      {p.excluded && " · left out (low liquidity)"}
                    </span>
                    <span className="num">
                      {usd(live.round.startPrices?.[p.coingeckoId])} → {usd(live.prices[p.coingeckoId])}
                    </span>
                  </div>
                </li>
              ))}
              {live.squad.transfer_hit > 0 && (
                <li className="card px-4 py-3 flex justify-between text-[14px]">
                  <span>Transfer hits</span>
                  <PointsChip value={-live.squad.transfer_hit} animate={false} />
                </li>
              )}
            </ul>
          )}
          <div className="mt-2 flex justify-end">
            <PricesByCG />
          </div>
          {live.squad && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link href={`/leaderboard?league=${league}`} className="h-12 pill border border-ink inline-flex items-center justify-center text-[14px]">
                See the table
              </Link>
              <Link href="/buy" className="h-12 pill bg-ink text-paper inline-flex items-center justify-center text-[14px] font-medium">
                Buy my squad
              </Link>
            </div>
          )}
        </section>
      )}

      {open && (
        <section className="mt-8 lg:mt-6 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between pb-1">
            <h2 className="font-serif text-[30px] leading-none">Next round</h2>
            <span className="text-[13px] text-muted">
              locks in <Countdown to={open.round.startsAt} />
            </span>
          </div>
          {open.squad ? (
            <ul className="card overflow-hidden">
              {open.squad.picks.map((p) => (
                <li key={p.coingeckoId} className="flex items-center justify-between px-4 py-3 border-b border-rule last:border-b-0 text-[15px]">
                  <span className="flex items-center gap-3">
                    <Logo id={p.coingeckoId} size={28} />
                    {nameOf(p.coingeckoId)} {p.coingeckoId === open.squad!.captain && <span className="captain-badge">Captain</span>}
                  </span>
                  <span className={p.call === "bull" ? "text-ink" : "text-neg"}>{p.call === "bull" ? "Bull ↑" : "Bear ↓"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[14px] text-muted">No squad yet for the next round.</p>
          )}
          <Link href={`/pick?league=${league}`} className="mt-4 h-12 pill border border-ink flex items-center justify-center text-[14px]">
            {open.squad ? "Edit next round's squad" : "Pick a squad"}
          </Link>
        </section>
      )}
      </div>
      <div className="mt-8">
        <Note>Live points compare the latest CoinGecko price with the round&apos;s start price (a 6-hour average). The final score uses a 6-hour average before the end.</Note>
      </div>
    </div>
  );
}
