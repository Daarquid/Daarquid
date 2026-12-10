"use client";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Leaderboard } from "@/components/ui/leaderboard";
import { TOKENS } from "@/config/tokens";
import { useAuth } from "@/components/AuthProvider";
import { short } from "@/components/SignInButton";
import { Countdown, LiveBadge, LogoStack, PageTitle, PointsChip, Tabs, pts, useJson } from "@/components/common";
import { NumberTicker } from "@/components/ui/number-ticker";
import { ShareCard } from "@/components/ShareCard";

type Entry = { rank: number; wallet: string; points: number; captain?: string; picks?: { coingeckoId: string }[] };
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

  // Movement arrows: ranks this phone saw on its last visit to this round (kept on the phone only).
  const [prev, setPrev] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    if (!q.data) return;
    const key = `pfl-ranks:${q.data.round.id}`;
    const ranks: Record<string, number> = {};
    let last: number | null = null;
    q.data.entries.forEach((e, i) => {
      const r = last !== null && q.data!.entries[i - 1].points === e.points ? ranks[q.data!.entries[i - 1].wallet] : i + 1;
      ranks[e.wallet] = r;
      last = e.points;
    });
    let stored: { at: number; ranks: Record<string, number> } | null = null;
    try {
      stored = JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {}
    const t = setTimeout(() => setPrev(stored?.ranks ?? null), 0);
    // Only roll the baseline forward once it's an hour old, so arrows survive a quick refresh.
    if (!stored || Date.now() - stored.at > 3600_000) {
      try {
        localStorage.setItem(key, JSON.stringify({ at: Date.now(), ranks }));
      } catch {}
    }
    return () => clearTimeout(t);
  }, [q.data]);

  return (
    <div className="fade-in">
      <PageTitle title="Standings" sub={q.data ? `${q.data.total} managers · ${q.data.round.id}` : "Loading…"} />
      <div className="grid gap-x-10 lg:grid-cols-[1fr_1.7fr] lg:items-start">
      <div className="lg:sticky lg:top-24">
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
          <span className="ml-auto py-2 text-muted inline-flex items-center gap-3">
            <LiveBadge />
            <Countdown to={q.data.round.endsAt} />
          </span>
        )}
      </div>

      {q.data?.me && (
        <div className="mt-3 bg-ink text-paper rounded-[20px] p-5 flex items-center justify-between gap-3">
          <div>
            <p className="eyebrow !text-inv-muted">Your rank</p>
            <p className="font-serif text-[48px] leading-none mt-1">
              <NumberTicker value={q.data.me.rank} />
              <span className="text-[16px] font-sans text-inv-muted"> of {q.data.total}</span>
            </p>
          </div>
          <div className="text-right">
            <PointsChip value={q.data.me.points} className="text-[16px]" />
            <button onClick={() => setShare(true)} className="mt-2 block h-10 px-4 pill bg-paper text-ink text-[14px] font-medium">
              Share my rank
            </button>
          </div>
        </div>
      )}

      </div>
      <div>
      <div className="mt-3 card p-3 sm:p-5">
        {q.data && q.data.entries.length === 0 ? (
          <div className="px-2 py-8 text-center">
            <p className="font-serif text-[30px] leading-tight">The table is wide open</p>
            <p className="mt-1 text-[14px] text-muted">No squads in this round yet. Pick yours for the next round and be the first name up here.</p>
            <Link href={`/pick?league=${league}`} className="mt-5 inline-flex h-11 px-6 pill items-center bg-ink text-paper text-[14px] font-medium">
              Pick your squad →
            </Link>
          </div>
        ) : q.data ? (
          <Leaderboard
            key={`${league}-${which}-${q.data.round.id}`}
            label={`${league === "global" ? "Global league" : "Daily Sprint"} standings, by points`}
            podium
            limit={50}
            unit="points"
            currentUserId={wallet ?? undefined}
            formatScore={(n) => pts(n)}
            entries={q.data.entries.map((e) => ({
              id: e.wallet,
              name: short(e.wallet),
              score: e.points,
              avatar: TOKENS.find((t) => t.coingeckoId === e.captain)?.logo,
              detail: e.picks ? <LogoStack ids={e.picks.map((x) => x.coingeckoId)} size={16} /> : undefined,
              previousRank: prev ? (prev[e.wallet] ?? "new") : undefined,
            }))}
          />
        ) : (
          <p className="px-2 py-6 text-[14px] text-muted">Loading…</p>
        )}
      </div>
      <p className="mt-3 text-[12px] text-muted">
        Scores from CoinGecko prices, updated hourly. Prices by CoinGecko. Arrows show moves since you last checked on this phone.
        {q.data?.entries.some((e) => e.wallet.startsWith("demo-")) && " Rows marked Demo are seeded demo managers; they can't win prizes."}
      </p>
      </div>
      </div>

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
