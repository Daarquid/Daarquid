"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { short } from "@/components/SignInButton";
import { Countdown, PageTitle, Tabs, pts, useJson } from "@/components/ui";
import { ShareCard } from "@/components/ShareCard";

type Entry = { rank: number; wallet: string; points: number };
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
          <button key={r} onClick={() => go(league, r)} className={`py-2 ${which === r ? "border-b border-ink" : "text-muted"}`}>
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
        <div className="mt-3 bg-stone p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[13px] text-muted">Your rank</p>
            <p className="font-serif text-[36px] leading-none">
              {q.data.me.rank}
              <span className="text-[16px] text-muted"> of {q.data.total}</span>
            </p>
          </div>
          <div className="text-right">
            <p className="num text-[22px] font-semibold">{pts(q.data.me.points)}</p>
            <button onClick={() => setShare(true)} className="mt-1 h-10 px-4 bg-ink text-white text-[14px]">
              Share my rank
            </button>
          </div>
        </div>
      )}

      <ol className="mt-3">
        {q.data?.entries.map((e) => (
          <li
            key={e.wallet}
            className={`flex items-baseline gap-4 py-3 border-b border-rule ${e.wallet === wallet ? "bg-stone px-3" : ""}`}
          >
            <span className="font-serif text-[24px] w-8">{e.rank}</span>
            <span className="flex-1 text-[15px]">{e.wallet === wallet ? "You" : short(e.wallet)}</span>
            <span className="num font-semibold">{pts(e.points)}</span>
          </li>
        ))}
        {q.data && q.data.entries.length === 0 && <p className="py-6 text-[14px] text-muted">No squads in this round yet.</p>}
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
