// A slow, endless strip of the pool's live prices, like a stadium scoreboard. Pure CSS transform animation
// (no JavaScript per frame), pauses on hover, and stands still when reduced motion is on.
import { Logo } from "@/components/common";

export type TickerItem = { id: string; name: string; price: number | null; change: number | null };

export function Ticker({ items }: { items: TickerItem[] }) {
  const row = (hidden: boolean) => (
    <ul className="ticker-row" aria-hidden={hidden || undefined}>
      {items.map((t) => (
        <li key={t.id} className="flex items-center gap-2.5 px-6 whitespace-nowrap">
          <Logo id={t.id} size={22} />
          <span className="text-[14px] font-medium">{t.name}</span>
          <span className="num text-[14px] text-ink-soft">
            {t.price == null ? "—" : t.price.toLocaleString("en-US", { style: "currency", currency: "USD" })}
          </span>
          {t.change != null && (
            <span className={`num text-[12px] px-2 py-0.5 rounded-full ${t.change >= 0 ? "bg-live/20 text-live-ink" : "bg-neg-bg text-neg"}`}>
              {t.change >= 0 ? "▲" : "▼"} {Math.abs(t.change).toFixed(2)}%
            </span>
          )}
          <span className="text-rule pl-4" aria-hidden="true">✦</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="ticker group relative -mx-4 sm:-mx-8 border-y border-rule bg-surface py-3 overflow-hidden" aria-label="Live prices, by CoinGecko">
      <div className="ticker-track">
        {row(false)}
        {row(true)}
      </div>
      <span className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-surface to-transparent" />
      <span className="absolute inset-y-0 right-0 flex items-center">
        <span className="pointer-events-none h-full w-16 bg-gradient-to-l from-surface to-transparent" />
        <span className="h-full flex items-center bg-surface pr-4 sm:pr-8 text-[11px] text-muted whitespace-nowrap">Prices by CoinGecko</span>
      </span>
    </div>
  );
}
