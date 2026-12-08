import Link from "next/link";
import { APP_TAGLINE } from "@/config/app";
import { ACTIVE_TOKENS } from "@/config/tokens";
import { markets } from "@/lib/coingecko";
import { SignInButton } from "@/components/SignInButton";
import { Logo } from "@/components/ui";

export const revalidate = 120;

export default async function Home() {
  const mk = await markets(ACTIVE_TOKENS.map((t) => t.coingeckoId)).catch(() => []);
  return (
    <div className="fade-in">
      <section className="pt-10 pb-8">
        <p className="text-[13px] text-muted">Free to play · Weekly prizes in real PreStocks</p>
        <h1 className="font-serif text-[48px] sm:text-[64px] leading-[1.0] mt-3 text-balance">{APP_TAGLINE}</h1>
        <div className="mt-6 flex flex-wrap gap-2" aria-hidden="true">
          {ACTIVE_TOKENS.map((t) => (
            <Logo key={t.coingeckoId} id={t.coingeckoId} size={44} />
          ))}
        </div>
        <p className="mt-5 text-[16px] leading-relaxed text-ink max-w-prose">
          OpenAI, Anthropic, SpaceX and Neuralink have no stock market. Their tokenized PreStocks price on Solana is the only live
          price anywhere, and it moves 24/7. Pick three, call Bull or Bear, and score from how they move.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <SignInButton big />
          <Link href="/pick" className="h-12 px-6 pill border-[1.5px] border-ink bg-card inline-flex items-center justify-center text-[15px]">
            See this week&apos;s companies
          </Link>
        </div>
      </section>

      <section className="py-6">
        <div className="flex items-baseline justify-between pb-2">
          <h2 className="font-serif text-[28px]">The pool</h2>
          <span className="text-[12px] text-muted">Prices by CoinGecko</span>
        </div>
        <ul className="card overflow-hidden">
          {ACTIVE_TOKENS.map((t) => {
            const m = mk.find((x) => x.id === t.coingeckoId);
            const ch = m?.price_change_percentage_24h ?? null;
            return (
              <li key={t.coingeckoId} className="flex items-center gap-3 px-4 py-3 border-b border-rule last:border-b-0">
                <Logo id={t.coingeckoId} size={32} />
                <span className="flex-1 text-[16px] truncate">{t.name}</span>
                <span className="num text-[15px]">
                  {m ? m.current_price.toLocaleString("en-US", { style: "currency", currency: "USD" }) : "—"}
                </span>
                <span className={`num text-[13px] w-16 text-right ${ch == null ? "text-muted" : ch >= 0 ? "text-bull-ink" : "text-bear-ink"}`}>
                  {ch == null ? "" : `${ch >= 0 ? "+" : ""}${ch.toFixed(1)}%`}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="py-4 grid gap-6 sm:grid-cols-3">
        {[
          ["Pick three", "100 credits. Popular companies cost more, so you can't just take the top three."],
          ["Bull or Bear", "10 points for every 1% move the way you called it. Your captain scores double."],
          ["Win real tokens", "Top of the weekly table wins PreStocks paid straight to their wallet."],
        ].map(([h, b], i) => (
          <div key={h} className={`card p-4 ${["bg-peach", "bg-sky", "bg-mint"][i]}`}>
            <h3 className="font-serif text-[24px]">{h}</h3>
            <p className="text-[14px] mt-1 leading-relaxed">{b}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 bg-ink text-paper p-5 rounded-[18px]">
        <h2 className="font-serif text-[28px]">Daily Sprint</h2>
        <p className="text-[14px] text-inv-muted mt-1">Same rules, 24 hours. A full round finishes every day at 00:00 UTC.</p>
        <Link href="/pick?league=sprint" className="mt-4 inline-flex h-11 px-5 pill items-center bg-paper text-ink text-[14px] font-medium">
          Enter today&apos;s Sprint
        </Link>
      </section>
    </div>
  );
}
