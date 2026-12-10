"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { SignInButton } from "@/components/SignInButton";
import { Countdown, Logo, Note, PageTitle, PricesByCG, Sparkline, Tabs, pct, useJson } from "@/components/common";
import { TiltCard } from "@/components/ui/tilt-card";
import { celebrate } from "@/components/ui/confetti";
import { NumberTicker } from "@/components/ui/number-ticker";

type Call = "bull" | "bear";
type Chip = "triple_captain" | "weekend_warrior" | "free_hit";
type PoolToken = {
  id: string; name: string; symbol: string; image: string | null; price: number | null; change24h: number | null;
  spark: number[]; credits: number; excluded: boolean; liquidity: number | null;
};
type Pool = { league: "global" | "sprint"; round: { id: string; startsAt: string; endsAt: string }; tokens: PoolToken[] };
type SquadResp = {
  open: { round: { id: string }; squad: { picks: { coingeckoId: string; call: Call }[]; captain: string; chip: Chip | null } | null };
  previousPicks: { coingeckoId: string; call: Call }[] | null;
  chipsUsed: { chip: Chip; round_id: string }[];
};

const CHIPS: { id: Chip; name: string; desc: string }[] = [
  { id: "triple_captain", name: "Triple Captain", desc: "Captain scores ×3" },
  { id: "weekend_warrior", name: "Weekend Warrior", desc: "Saturday & Sunday moves count double" },
  { id: "free_hit", name: "Free Hit", desc: "Unlimited changes this week, no −4 hits" },
];
const BUDGET = 100;

export function PickScreen() {
  const sp = useSearchParams();
  const router = useRouter();
  const league = sp.get("league") === "sprint" ? "sprint" : "global";
  const { wallet } = useAuth();
  const pool = useJson<Pool>(`/api/pool?league=${league}`);
  const mine = useJson<SquadResp>(wallet ? `/api/squad?league=${league}` : null, [wallet]);

  const [picks, setPicks] = useState<Record<string, Call>>({});
  const [captain, setCaptain] = useState<string | null>(null);
  const [chip, setChip] = useState<Chip | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Prefill from the saved squad (adjust state during render when the source changes)
  const source: unknown = mine.data ?? league;
  const [loadedFrom, setLoadedFrom] = useState<unknown>(null);
  if (loadedFrom !== source) {
    setLoadedFrom(source);
    const s = mine.data?.open.squad;
    setPicks(s ? Object.fromEntries(s.picks.map((p) => [p.coingeckoId, p.call])) : {});
    setCaptain(s?.captain ?? null);
    setChip(s?.chip ?? null);
  }

  const tokens = pool.data?.tokens ?? [];
  const ids = Object.keys(picks);
  const spent = ids.reduce((a, id) => a + (tokens.find((t) => t.id === id)?.credits ?? 0), 0);
  const prevIds = mine.data?.previousPicks?.map((p) => p.coingeckoId) ?? null;
  const transfers = league === "global" && prevIds && prevIds.length ? ids.filter((id) => !prevIds.includes(id)).length : 0;
  const hit = chip === "free_hit" ? 0 : Math.max(0, transfers - 1) * 4;
  const usedElsewhere = useMemo(
    () => new Set((mine.data?.chipsUsed ?? []).filter((c) => c.round_id !== mine.data?.open.round.id).map((c) => c.chip)),
    [mine.data],
  );

  function toggle(id: string, call: Call) {
    setMsg(null);
    setPicks((p) => {
      const n = { ...p };
      if (n[id] === call) {
        delete n[id];
        if (captain === id) setCaptain(null);
      } else if (n[id] || Object.keys(n).length < 3) n[id] = call;
      else setMsg({ ok: false, text: "You already have 3 picks. Remove one first." });
      return n;
    });
  }

  async function save() {
    setSaving(true);
    setMsg(null);
    const r = await fetch("/api/squad", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        league,
        picks: ids.map((id) => ({ coingeckoId: id, call: picks[id] })),
        captain,
        chip: league === "global" ? chip : null,
      }),
    });
    const j = await r.json();
    setSaving(false);
    if (r.ok) {
      setMsg({ ok: true, text: j.transferHit ? `Locked in. ${j.transfers} transfers, −${j.transferHit} pts.` : "Squad locked in. Good luck!" });
      celebrate();
      mine.reload();
    } else setMsg({ ok: false, text: j.error ?? "Could not save" });
  }

  const ready = ids.length === 3 && !!captain && spent <= BUDGET;

  return (
    <div className="fade-in pb-28">
      <PageTitle
        title="Pick your squad"
        sub={
          pool.data ? (
            <>
              {league === "global" ? "Gameweek" : "Sprint"} starting{" "}
              {new Date(pool.data.round.startsAt).toUTCString().slice(0, 22)} UTC · locks in{" "}
              <Countdown to={pool.data.round.startsAt} />
            </>
          ) : (
            "Loading…"
          )
        }
      />
      <div className="grid gap-4 lg:grid-cols-2 lg:items-center">
        <div className="lg:max-w-md">
          <Tabs
            value={league}
            onChange={(v) => router.replace(`/pick?league=${v}`)}
            options={[
              { value: "global", label: "Global · weekly" },
              { value: "sprint", label: "Daily Sprint" },
            ]}
          />
        </div>
        {!wallet && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 card p-5">
            <p className="text-[14px] flex-1">Sign in with your wallet to save a squad. It&apos;s free and moves no funds.</p>
            <SignInButton big />
          </div>
        )}
      </div>
      {pool.error && <p className="mt-4 text-neg text-[14px]">{pool.error}</p>}

      <div className="mt-4 flex items-baseline justify-between gap-3">
        <p className="text-[13px] text-muted">Tap Bull or Bear to add a company. Tap again to remove.</p>
        <PricesByCG className="shrink-0" />
      </div>

      <ul className="stagger mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tokens.map((t) => {
          const sel = picks[t.id];
          const isCap = captain === t.id;
          return (
            <li key={t.id} className={t.excluded ? "opacity-50" : ""}>
              <TiltCard className={`card p-4 transition-colors ${sel ? "border-ink" : ""}`}>
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-3 min-w-0">
                    <Logo id={t.id} size={40} />
                    <span className="min-w-0">
                      <span className="eyebrow block">{t.symbol}</span>
                      <span className="font-serif text-[30px] leading-none truncate block">{t.name}</span>
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {isCap && <span className="captain-badge">Captain ×2</span>}
                    <span className="pill border border-rule text-[12px] px-2.5 py-0.5 num font-semibold">{t.credits} cr</span>
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-[22px] font-semibold">
                    {t.price != null ? <NumberTicker value={t.price} prefix="$" decimals={2} rollOnMount={false} className="font-semibold" /> : "—"}
                  </span>
                  <span className={`num text-[14px] font-semibold ${t.change24h == null ? "text-muted" : t.change24h >= 0 ? "text-ink" : "text-neg"}`}>
                    {pct(t.change24h)} · 24h
                  </span>
                </div>
                <Sparkline data={t.spark} className="mt-2 text-ink" />
                <div className="flex justify-between text-[12px] text-muted">
                  <span className="eyebrow !text-[10px]">7 days</span>
                  <PricesByCG />
                </div>
                {t.excluded ? (
                  <p className="mt-2 text-[13px]">Left out this round: its trading pool is under $20K, so its price is too easy to push around.</p>
                ) : (
                  <div className="mt-3 flex gap-2">
                    {(["bull", "bear"] as Call[]).map((c) => (
                      <button
                        key={c}
                        onClick={() => toggle(t.id, c)}
                        aria-pressed={sel === c}
                        className={`h-11 flex-1 pill text-[15px] font-medium transition-colors ${
                          sel === c
                            ? c === "bull"
                              ? "bg-ink text-paper border border-ink"
                              : "border-2 border-ink bg-surface text-ink"
                            : "border border-rule text-ink-soft hover:border-ink"
                        }`}
                      >
                        {c === "bull" ? "Bull ↑" : "Bear ↓"}
                        {sel === c && " ✓"}
                      </button>
                    ))}
                    {sel && (
                      <button
                        onClick={() => setCaptain(isCap ? null : t.id)}
                        aria-pressed={isCap}
                        className={`h-11 px-4 pill text-[14px] ${isCap ? "bg-captain text-paper" : "border border-rule"}`}
                      >
                        {isCap ? "Captain ✓" : "Captain"}
                      </button>
                    )}
                  </div>
                )}
              </TiltCard>
            </li>
          );
        })}
      </ul>

      {league === "global" && (
        <section className="mt-6">
          <p className="eyebrow">Once a season</p>
          <h2 className="font-serif text-[30px] leading-none mt-1">Chips</h2>
          <p className="text-[13px] text-muted mt-1">Each chip once a season. One chip per gameweek.</p>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {CHIPS.map((c) => {
              const used = usedElsewhere.has(c.id);
              return (
                <button
                  key={c.id}
                  disabled={used}
                  onClick={() => setChip(chip === c.id ? null : c.id)}
                  aria-pressed={chip === c.id}
                  className={`text-left p-3 rounded-2xl border ${chip === c.id ? "bg-captain text-paper border-captain" : "bg-surface border-rule"} disabled:opacity-40`}
                >
                  <span className="font-medium">{c.name}</span>
                  <span className={`block text-[13px] ${chip === c.id ? "text-inv-muted" : "text-muted"}`}>
                    {used ? "Already used" : c.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className="mt-6">
        <Note>
          Scoring: 10 pts per 1% in your direction, captain ×2. Start and end prices are 6-hour averages of hourly
          CoinGecko prices, so one late pump can&apos;t win it. Each pick is capped at ±300.
          {league === "global" && " 1 free transfer a week, then −4 each."}
        </Note>
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-paper/95 backdrop-blur border-t-[1.5px] border-ink z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3">
          <div className="flex justify-between text-[13px]">
            <span>
              {ids.length}/3 picks{captain ? "" : " · no captain"}
              {transfers > 0 && ` · ${transfers} transfer${transfers > 1 ? "s" : ""}${hit ? ` (−${hit})` : ""}`}
            </span>
            <span className={`num ${spent > BUDGET ? "text-neg font-semibold" : ""}`}>
              <NumberTicker value={spent} rollOnMount={false} className="font-semibold" /> of {BUDGET} credits
            </span>
          </div>
          <div className="h-2 pill bg-surface-muted mt-2 overflow-hidden">
            <div className={`h-full transition-[width] ${spent > BUDGET ? "bg-neg" : "bg-ink"}`} style={{ width: `${Math.min(100, spent)}%` }} />
          </div>
          <div className="mt-3 flex gap-2 items-center">
            <button
              onClick={save}
              disabled={!wallet || !ready || saving}
              className="h-12 flex-1 pill bg-ink text-paper text-[15px] font-medium disabled:opacity-35"
            >
              {saving ? "Saving…" : mine.data?.open.squad ? "Update squad" : "Save squad"}
            </button>
            {mine.data?.open.squad && (
              <Link href={`/squad?league=${league}`} className="h-12 px-4 pill border border-ink inline-flex items-center text-[14px]">
                My squad
              </Link>
            )}
          </div>
          {msg && <p className={`mt-2 text-[13px] ${msg.ok ? "text-ink font-medium" : "text-neg"}`}>{msg.text}</p>}
        </div>
      </div>
    </div>
  );
}
