"use client";
import { useState } from "react";
import { APP_NAME } from "@/config/app";

type Props = { wallet: string; league: string; rank: number; total: number; points: number; roundId: string; onClose: () => void };

/** Share sheet: X post (with link card), and a downloadable 9:16 image for TikTok / Reels. */
export function ShareCard(p: Props) {
  const [fmt, setFmt] = useState<"story" | "post">("story");
  const qs = new URLSearchParams({
    rank: String(p.rank),
    total: String(p.total),
    points: String(Math.round(p.points)),
    league: p.league,
    round: p.roundId,
    w: p.wallet.slice(0, 4) + "…" + p.wallet.slice(-4),
  });
  const img = `/api/og?${qs}&fmt=${fmt}`;
  const pageUrl = typeof window !== "undefined" ? `${window.location.origin}/share?${qs}` : "";
  const text = `I'm #${p.rank} of ${p.total} in ${APP_NAME} (${p.league === "sprint" ? "Daily Sprint" : "this gameweek"}), trading pre-IPO companies like OpenAI and Neuralink. Prices by @coingecko on @solana.`;
  const xUrl = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(pageUrl)}`;

  async function nativeShare() {
    try {
      const blob = await fetch(img).then((r) => r.blob());
      const file = new File([blob], "my-rank.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text });
      else window.open(img, "_blank");
    } catch {
      /* user cancelled */
    }
  }

  return (
    <div className="fixed inset-0 z-30 bg-black/60 flex items-end sm:items-center justify-center" onClick={p.onClose}>
      <div className="bg-paper w-full max-w-md p-5 max-h-[92dvh] overflow-y-auto rounded-t-[22px] sm:rounded-[22px]" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-baseline">
          <h2 className="font-serif text-[28px]">Share your rank</h2>
          <button onClick={p.onClose} className="h-10 px-3 text-[14px]" aria-label="Close">Close</button>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1 p-1 pill border-[1.5px] border-ink bg-card">
          {(["story", "post"] as const).map((f) => (
            <button key={f} onClick={() => setFmt(f)} className={`h-9 pill text-[14px] ${fmt === f ? "bg-ink text-paper" : ""}`}>
              {f === "story" ? "TikTok / Reels" : "X post"}
            </button>
          ))}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img} alt="Your rank card" className={`mt-3 w-full rounded-2xl border border-rule ${fmt === "story" ? "max-h-[50dvh] object-contain" : ""}`} />
        <div className="mt-3 grid gap-2">
          <a href={xUrl} target="_blank" rel="noreferrer" className="h-12 pill bg-ink text-paper flex items-center justify-center text-[15px] font-medium">
            Post on X
          </a>
          <button onClick={nativeShare} className="h-12 pill border-[1.5px] border-ink bg-card text-[15px]">
            Save or share image
          </button>
          <p className="text-[12px] text-muted">On a phone you can also press and hold the image to save it.</p>
        </div>
      </div>
    </div>
  );
}
