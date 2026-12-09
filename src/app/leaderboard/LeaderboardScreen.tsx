"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { short } from "@/components/SignInButton";
import { Countdown, LogoStack, PageTitle, Tabs, pts, useJson } from "@/components/common";
import { ShareCard } from "@/components/ShareCard";

type Entry = { rank: number; wallet: string; points: number; picks?: { coingeckoId: string }[] };
type Resp = {
  league: "global" | "sprint";
  round: { id: string; startsAt: string; endsAt: string; status: string };
  entries: Entry[];
  total: number;
  me: Entry | null;
};

export function LeaderboardScreen() {
  const sp = useSearchParams();
  const router = useRouter();
  const league = sp.get("league") === "sprint" ? "sprint" : "global";
  const which = sp.get("round") === "previous" ? "previous" : "live";
  const { wallet } = useAuth();
  const q = useJson<Resp>(`/api/leaderboard?league=${league}&round=${which}`, [wallet]);
  const [share, setShare] = useState(false);
  const go = (l: string, r: string) => router.replace(`/leaderboard?league=${l}&round=${r}`);

  return (
    <div className="fade-in">
      <PageTitle title="Standings" sub={q.data ? `${q.data.total} managers · ${q.data.round.id}` : "Loading…"} />
      <Tabs
        value={league}
        onChange={(v) => go(v, which)}
        options={[
          { value: "global", label: "Global · weekly" },
          { value: "sprint", label: "Daily Sprint" },
        ]}
      />
      <div className="mt-2 flex gap-4 text-[14px]">
        {(["live", "previous"] as const).map((r) => (
          <button key={r} onClick={() => go(league, r)} className={`py-2 ${which === r ? "border-b-2 border-ink font-medium" : "text-muted"}`}>
            {r === "live" ? "Running now" : "Last round"}
          </button>
        ))}
        {q.data && which === "live" && (
          <span className="ml-auto py-2 text-muted">
            ends in <Countdown to={q.data.round.endsAt} />
          </span>
        )}
      </div>

      {q.data?.me && (
        <div className="mt-3 card bg-surface-sunken p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[13px] text-muted">Your rank</p>
            <p className="font-serif text-[36px] leading-none">
              {q.data.me.rank}
              <span className="text-[16px] text-muted"> of {q.data.total}</span>
            </p>
          </div>
          <div className="text-right">
            <p className="num text-[22px] font-semibold">{pts(q.data.me.points)}</p>
            <button onClick={() => setShare(true)} className="mt-1 h-10 px-4 pill bg-ink text-paper text-[14px] font-medium">
              Share my rank
            </button>
          </div>
        </div>
      )}

      <ol className="mt-3 card overflow-hidden">
        {q.data?.entries.map((e) => (
          <li
            key={e.wallet}
            className={`flex items-center gap-3 px-4 py-3 border-b border-rule last:border-b-0 ${e.wallet === wallet ? "bg-surface-sunken" : ""}`}
          >
            <span
              className={`size-8 shrink-0 pill inline-flex items-center justify-center text-[14px] font-semibold num ${
                e.rank === 1 ? "bg-surface-sunken" : e.rank === 2 ? "bg-surface-sunken" : e.rank === 3 ? "bg-surface-sunken" : "border border-rule"
              }`}
            >
              {e.rank}
            </span>
            <span className="flex-1 min-w-0 text-[15px] truncate">{e.wallet === wallet ? "You" : short(e.wallet)}</span>
            {e.picks && <LogoStack ids={e.picks.map((x) => x.coingeckoId)} />}
            <span className="num font-semibold">{pts(e.points)}</span>
          </li>
        ))}
        {q.data && q.data.entries.length === 0 && <li className="px-4 py-6 text-[14px] text-muted">No squads in this round yet.</li>}
      </ol>
      <p className="mt-3 text-[12px] text-muted">
        Scores from CoinGecko prices, updated hourly. Prices by CoinGecko.
        {q.data?.entries.some((e) => e.wallet.startsWith("demo-")) && " Rows marked Demo are seeded demo managers; they can't win prizes."}
      </p>

      {share && q.data?.me && wallet && (
        <ShareCard
          onClose={() => setShare(false)}
          wallet={wallet}
          league={league}
          rank={q.data.me.rank}
          total={q.data.total}
          points={q.data.me.points}
          roundId={q.data.round.id}
        />
      )}
    </div>
  );
}
