"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { SignInButton } from "@/components/SignInButton";
import { Countdown, Note, PageTitle, PricesByCG, Sparkline, Tabs, pct, usd, useJson } from "@/components/ui";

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
      setMsg({ ok: true, text: j.transferHit ? `Saved. ${j.transfers} transfers, −${j.transferHit} pts.` : "Squad saved." });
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
      <Tabs
        value={league}
        onChange={(v) => router.replace(`/pick?league=${v}`)}
        options={[
          { value: "global", label: "Global · weekly" },
          { value: "sprint", label: "Daily Sprint" },
        ]}
      />
      {!wallet && (
        <div className="mt-4 flex flex-col gap-3 border border-ink p-4">
          <p className="text-[14px]">Sign in with your wallet to save a squad. It&apos;s free and moves no funds.</p>
          <SignInButton big />
        </div>
      )}
      {pool.error && <p className="mt-4 text-bear text-[14px]">{pool.error}</p>}

      <div className="mt-4 flex items-baseline justify-between">
        <p className="text-[13px] text-muted">Tap Bull or Bear to add a company. Tap again to remove.</p>
        <PricesByCG />
      </div>

      <ul className="mt-2">
        {tokens.map((t, i) => {
          const sel = picks[t.id];
          const isCap = captain === t.id;
          return (
            <li key={t.id} className={`border-b border-ink py-4 ${t.excluded ? "opacity-45" : ""}`}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-serif text-[30px] leading-none">
                  {t.name} {isCap && <i className="text-[17px] text-bear">captain</i>}
                </span>
                <span className="text-[13px] text-muted whitespace-nowrap">
                  Lot {String(i + 1).padStart(2, "0")} · <b className="text-ink font-semibold">{t.credits} cr</b>
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="num text-[20px] font-semibold">{usd(t.price)}</span>
                <span className={`num text-[14px] font-semibold ${t.change24h == null ? "text-muted" : t.change24h >= 0 ? "text-bull" : "text-bear"}`}>
                  {pct(t.change24h)} · 24h
                </span>
              </div>
              <Sparkline data={t.spark} className="mt-2 text-ink" />
              <div className="flex justify-between text-[12px] text-muted">
                <span>7 days</span>
                <PricesByCG />
              </div>
              {t.excluded ? (
                <p className="mt-2 text-[13px]">Left out this round: its trading pool is under $20K, so its price is too easy to push around.</p>
              ) : (
                <div className="mt-3 flex gap-2">
                  <div className="grid grid-cols-2 border border-ink flex-1">
                    {(["bull", "bear"] as Call[]).map((c) => (
                      <button
                        key={c}
                        onClick={() => toggle(t.id, c)}
                        aria-pressed={sel === c}
                        className={`h-11 text-[15px] ${sel === c ? (c === "bull" ? "bg-bull text-white" : "bg-bear text-white") : "bg-white"}`}
                      >
                        {c === "bull" ? "Bull ↑" : "Bear ↓"}
                      </button>
                    ))}
                  </div>
                  {sel && (
                    <button
                      onClick={() => setCaptain(isCap ? null : t.id)}
                      aria-pressed={isCap}
                      className={`h-11 px-3 border border-ink text-[14px] ${isCap ? "bg-ink text-white" : ""}`}
                    >
                      {isCap ? "Captain ✓" : "Make captain"}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {league === "global" && (
        <section className="mt-6">
          <h2 className="font-serif text-[26px] border-b border-ink pb-1">Chips</h2>
          <p className="text-[13px] text-muted mt-1">Each chip once a season. One chip per gameweek.</p>
          <div className="mt-2 grid gap-2">
            {CHIPS.map((c) => {
              const used = usedElsewhere.has(c.id);
              return (
                <button
                  key={c.id}
                  disabled={used}
                  onClick={() => setChip(chip === c.id ? null : c.id)}
                  aria-pressed={chip === c.id}
                  className={`text-left p-3 border ${chip === c.id ? "border-ink bg-ink text-white" : "border-rule"} disabled:opacity-40`}
                >
                  <span className="font-medium">{c.name}</span>
                  <span className={`block text-[13px] ${chip === c.id ? "text-[#ddd]" : "text-muted"}`}>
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

      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-ink z-10">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-3">
          <div className="flex justify-between text-[13px]">
            <span>
              {ids.length}/3 picks{captain ? "" : " · no captain"}
              {transfers > 0 && ` · ${transfers} transfer${transfers > 1 ? "s" : ""}${hit ? ` (−${hit})` : ""}`}
            </span>
            <span className={`num ${spent > BUDGET ? "text-bear font-semibold" : ""}`}>{spent} of {BUDGET} credits</span>
          </div>
          <div className="h-[2px] bg-rule mt-2">
            <div className={`h-[2px] ${spent > BUDGET ? "bg-bear" : "bg-ink"}`} style={{ width: `${Math.min(100, spent)}%` }} />
          </div>
          <div className="mt-3 flex gap-2 items-center">
            <button
              onClick={save}
              disabled={!wallet || !ready || saving}
              className="h-12 flex-1 bg-ink text-white text-[15px] disabled:opacity-35"
            >
              {saving ? "Saving…" : mine.data?.open.squad ? "Update squad" : "Save squad"}
            </button>
            {mine.data?.open.squad && (
              <Link href={`/squad?league=${league}`} className="h-12 px-4 border border-ink inline-flex items-center text-[14px]">
                My squad
              </Link>
            )}
          </div>
          {msg && <p className={`mt-2 text-[13px] ${msg.ok ? "text-bull" : "text-bear"}`}>{msg.text}</p>}
        </div>
      </div>
    </div>
  );
}
