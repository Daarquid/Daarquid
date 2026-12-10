import Link from "next/link";
import { APP_TAGLINE } from "@/config/app";
import { ACTIVE_TOKENS } from "@/config/tokens";
import { markets } from "@/lib/coingecko";
import { SignInButton } from "@/components/SignInButton";
import { Logo } from "@/components/common";
import { BackgroundPaths } from "@/components/ui/background-paths";
import { Reveal, Stagger } from "@/components/motion/Reveal";
import { Ticker } from "@/components/motion/Ticker";

export const revalidate = 120;

export default async function Home() {
  const mk = await markets(ACTIVE_TOKENS.map((t) => t.coingeckoId)).catch(() => []);
  return (
    <div className="fade-in">
      <BackgroundPaths
        title={APP_TAGLINE}
        eyebrow="Members' matchday · Free to play"
        className="-mx-4 sm:-mx-6 w-auto min-h-[78dvh] py-14"
      >
        <p className="text-[16px] leading-relaxed text-ink-soft max-w-md mx-auto">
          OpenAI, Anthropic, SpaceX and Neuralink have no stock market. Their tokenized PreStocks price on Solana is the
          only live price anywhere. Pick three, call Bull or Bear, and score from how they move.
        </p>
        <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center items-center">
          <SignInButton big />
          <Link href="/pick" className="h-12 px-6 pill border border-ink bg-surface inline-flex items-center justify-center text-[15px]">
            See this week&apos;s companies →
          </Link>
        </div>
        <div aria-hidden="true">
          <Stagger className="mt-8 flex flex-wrap justify-center gap-2" start={1.1} step={0.07}>
            {ACTIVE_TOKENS.map((t) => (
              <Logo key={t.coingeckoId} id={t.coingeckoId} size={36} />
            ))}
          </Stagger>
        </div>
      </BackgroundPaths>

      <Ticker
        items={ACTIVE_TOKENS.map((t) => {
          const m = mk.find((x) => x.id === t.coingeckoId);
          return { id: t.coingeckoId, name: t.name, price: m?.current_price ?? null, change: m?.price_change_percentage_24h ?? null };
        })}
      />

      <Reveal as="section" className="py-6 mt-6">
        <div className="flex items-baseline justify-between pb-2">
          <div>
            <p className="eyebrow">This week</p>
            <h2 className="font-serif text-[34px] leading-none mt-1">The pool</h2>
          </div>
          <span className="text-[12px] text-muted">Prices by CoinGecko</span>
        </div>
        <ul className="card overflow-hidden grid sm:grid-cols-2 lg:grid-cols-3">
          {ACTIVE_TOKENS.map((t) => {
            const m = mk.find((x) => x.id === t.coingeckoId);
            const ch = m?.price_change_percentage_24h ?? null;
            return (
              <li key={t.coingeckoId} className="flex items-center gap-3 px-4 py-3 lg:py-4 border-b border-rule sm:border-r">
                <Logo id={t.coingeckoId} size={32} />
                <span className="flex-1 text-[16px] truncate">{t.name}</span>
                <span className="num text-[15px]">
                  {m ? m.current_price.toLocaleString("en-US", { style: "currency", currency: "USD" }) : "—"}
                </span>
                <span className={`num text-[13px] w-16 text-right ${ch == null ? "text-muted" : ch >= 0 ? "text-ink" : "text-neg"}`}>
                  {ch == null ? "" : `${ch >= 0 ? "+" : ""}${ch.toFixed(1)}%`}
                </span>
              </li>
            );
          })}
        </ul>
      </Reveal>

      <section className="py-4 grid gap-6 sm:grid-cols-3">
        {[
          ["Pick three", "100 credits. Popular companies cost more, so you can't just take the top three."],
          ["Bull or Bear", "10 points for every 1% move the way you called it. Your captain scores double."],
          ["Win real tokens", "Top of the weekly table wins PreStocks paid straight to their wallet."],
        ].map(([h, b], i) => (
          <Reveal key={h} delay={i * 0.12} className="card p-5 transition-transform duration-300 hover:-translate-y-1">
            <p className="eyebrow">Rule {String(i + 1).padStart(2, "0")}</p>
            <h3 className="font-serif text-[28px] leading-tight mt-1">{h}</h3>
            <p className="text-[14px] mt-1 leading-relaxed text-ink-soft">{b}</p>
          </Reveal>
        ))}
      </section>

      <Reveal y={40} className="mt-6">
      <section className="bg-ink text-paper p-6 lg:p-10 rounded-[20px] lg:flex lg:items-end lg:justify-between lg:gap-8">
        <div>
        <p className="eyebrow flex items-center gap-2 !text-inv-muted"><span className="live-dot" /> Live every day</p>
        <h2 className="font-serif text-[36px] leading-none mt-2">Daily Sprint</h2>
        <p className="text-[14px] text-inv-muted mt-1">Same rules, 24 hours. A full round finishes every day at 00:00 UTC.</p>
        </div>
        <Link href="/pick?league=sprint" className="mt-4 shrink-0 inline-flex h-11 px-5 pill items-center bg-paper text-ink text-[14px] font-medium">
          Enter today&apos;s Sprint
        </Link>
      </section>
      </Reveal>
    </div>
  );
}
