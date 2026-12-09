import { db } from "@/lib/db";
import { PageTitle } from "@/components/common";

export const dynamic = "force-dynamic";
export const metadata = { title: "Winners" };

const short = (w: string) => `${w.slice(0, 4)}…${w.slice(-4)}`;

export default async function Winners() {
  const winners = await db().listWinners().catch(() => []);
  const rounds = [...new Set(winners.map((w) => w.round_id))];
  return (
    <div className="fade-in">
      <PageTitle title="Winners" sub="Weekly prizes are paid in PreStocks tokens from the sponsor treasury, straight to winners' wallets." />
      <div className="bg-ink text-paper rounded-[20px] p-5 lg:p-8 text-[14px] lg:text-[16px] leading-relaxed">
        <p className="eyebrow !text-inv-muted mb-2">Prizes each gameweek</p>
        1st $50 · 2nd $25 · 3rd $10 of OpenAI PreStocks. No purchase needed to play or win.
      </div>
      {rounds.length === 0 && <p className="mt-6 text-[14px] text-muted">The first gameweek is still running. Winners appear here with on-chain payout links.</p>}
      <div className="grid gap-x-8 md:grid-cols-2">
      {rounds.map((r) => (
        <section key={r} className="mt-6">
          <h2 className="font-serif text-[26px] pb-1">{r.replace("gw-", "Gameweek from ").replace("sprint-", "Sprint ")}</h2>
          <ul className="card overflow-hidden">
            {winners
              .filter((w) => w.round_id === r)
              .map((w) => (
                <li key={w.rank} className="flex items-baseline gap-4 px-4 py-3 border-b border-rule last:border-b-0">
                  <span className={`size-8 pill inline-flex items-center justify-center font-serif text-[18px] ${w.rank === 1 ? "bg-ink text-paper" : "bg-surface-muted"}`}>{w.rank}</span>
                  <span className="flex-1 text-[15px]">{short(w.wallet)}</span>
                  <span className="num text-[14px]">
                    ${Number(w.prize_usd)} {w.token_symbol}
                  </span>
                  {w.tx_signature ? (
                    <a className="text-[13px] underline" href={`https://solscan.io/tx/${w.tx_signature}`} target="_blank" rel="noreferrer">
                      Paid ↗
                    </a>
                  ) : (
                    <span className="text-[13px] text-muted">Pending</span>
                  )}
                </li>
              ))}
          </ul>
        </section>
      ))}
      </div>
    </div>
  );
}
