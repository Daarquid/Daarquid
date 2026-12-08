"use client";
import { useEffect, useState } from "react";
import { TOKENS } from "@/config/tokens";

const TINTS = ["bg-peach", "bg-sky", "bg-mint", "bg-lilac"] as const;
/** Pastel card colour for a company (stable per company). */
export const tintOf = (id: string) => TINTS[Math.max(0, TOKENS.findIndex((t) => t.coingeckoId === id)) % TINTS.length];

/** Company token logo (hosted by CoinGecko). */
export function Logo({ id, size = 32, className = "" }: { id: string; size?: number; className?: string }) {
  const t = TOKENS.find((x) => x.coingeckoId === id);
  if (!t) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={t.logo}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className={`shrink-0 rounded-full border-[1.5px] border-ink bg-card ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

/** Up to three small overlapping logos (a squad at a glance). */
export function LogoStack({ ids, size = 22 }: { ids: string[]; size?: number }) {
  return (
    <span className="inline-flex">
      {ids.map((id, i) => (
        <Logo key={id} id={id} size={size} className={i ? "-ml-1.5" : ""} />
      ))}
    </span>
  );
}

export const usd = (n: number | null | undefined, max = 2) =>
  n == null ? "—" : n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: max });
export const ngn = (n: number | null | undefined) =>
  n == null ? "—" : `₦${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
export const pct = (n: number | null | undefined) => (n == null ? "—" : `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`);
export const pts = (n: number) => `${n > 0 ? "+" : ""}${Math.round(n * 10) / 10}`;

export function PricesByCG({ className = "" }: { className?: string }) {
  return (
    <a
      href="https://www.coingecko.com"
      target="_blank"
      rel="noreferrer"
      className={`text-[12px] text-muted underline-offset-2 hover:underline ${className}`}
    >
      Prices by CoinGecko
    </a>
  );
}

export function Sparkline({ data, className = "" }: { data: number[]; className?: string }) {
  if (!data || data.length < 2) return <div className={`h-12 ${className}`} />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const W = 320;
  const H = 48;
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * W},${max === min ? H / 2 : H - 3 - ((v - min) / (max - min)) * (H - 6)}`)
    .join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={`w-full h-12 ${className}`} aria-hidden="true">
      <polyline fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" points={pts} />
    </svg>
  );
}

function fmtLeft(ms: number) {
  if (ms <= 0) return "now";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return d > 0 ? `${d}d ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m` : `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(sec).padStart(2, "0")}s`;
}

export function Countdown({ to, className = "" }: { to: string | number; className?: string }) {
  const target = typeof to === "string" ? Date.parse(to) : to;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setNow(Date.now()), 0);
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(t);
      clearInterval(i);
    };
  }, []);
  return <span className={`num ${className}`}>{now == null ? "…" : fmtLeft(target - now)}</span>;
}

export function useJson<T>(url: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!url) return;
    let off = false;
    fetch(url)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? `Error ${r.status}`);
        return j;
      })
      .then((j) => !off && (setData(j), setError(null)))
      .catch((e) => !off && setError(e.message));
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, tick, ...deps]);
  return { data, error, loading: !!url && data == null && error == null, reload: () => setTick((t) => t + 1) };
}

export function Tabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid gap-1 p-1 pill border-[1.5px] border-ink bg-card" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`h-10 pill text-[14px] transition-colors ${value === o.value ? "bg-ink text-paper" : "text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PageTitle({ title, sub }: { title: string; sub?: React.ReactNode }) {
  return (
    <div className="pt-6 pb-4">
      <h1 className="font-serif text-[40px] leading-[1.05] text-balance">{title}</h1>
      {sub && <p className="mt-2 text-[15px] text-muted">{sub}</p>}
    </div>
  );
}

export function Note({ children }: { children: React.ReactNode }) {
  return <p className="bg-stone rounded-2xl px-4 py-3 text-[14px] leading-relaxed">{children}</p>;
}
