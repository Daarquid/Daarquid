import { DISCLAIMER } from "@/config/app";

export function Footer() {
  return (
    <footer className="border-t border-rule mt-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-5 text-[12px] text-muted text-center leading-relaxed">
        <p className="eyebrow !text-[10px]">{DISCLAIMER}</p>
        <p className="mt-1">Tokenized shares by PreStocks · Prices by CoinGecko · Swaps by Jupiter · Built on Solana</p>
      </div>
    </footer>
  );
}
