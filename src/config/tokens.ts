/**
 * Verified token pool (checked 2026-12-08 against CoinGecko /coins/{id}
 * detail_platforms.solana and on-chain getAccountInfo).
 * Every mint is Token-2022 with the scaledUiAmount extension — read the
 * multiplier at runtime (src/lib/solana/multiplier.ts), never hardcode it.
 *
 * A company IPOs?  Set `is_public: true` and it drops out of the game.
 */
export type PoolToken = {
  symbol: string;
  name: string;
  coingeckoId: string;
  mint: string;
  decimals: number;
  is_public: boolean;
};

export const TOKENS: PoolToken[] = [
  { symbol: "OPENAI", name: "OpenAI", coingeckoId: "openai-prestocks-2", mint: "PreweJYECqtQwBtpxHL171nL2K6umo692gTm7Q3rpgF", decimals: 9, is_public: false },
  { symbol: "NEURALINK", name: "Neuralink", coingeckoId: "neuralink-prestocks", mint: "PrekqLJvJ3qVdXmBGDiexvwUTF4rLFDa6HWS4HJbw9S", decimals: 9, is_public: false },
  { symbol: "ANDURIL", name: "Anduril", coingeckoId: "anduril-prestocks-2", mint: "PresTj4Yc2bAR197Er7wz4UUKSfqt6FryBEdAriBoQB", decimals: 9, is_public: false },
  { symbol: "KALSHI", name: "Kalshi", coingeckoId: "kalshi-prestocks", mint: "PreLWGkkeqG1s4HEfFZSy9moCrJ7btsHuUtfcCeoRua", decimals: 9, is_public: false },
  { symbol: "FIGURE", name: "Figure AI", coingeckoId: "figure-ai-prestocks", mint: "PreZad18qfPtbxNpMtMuAuX2zVpvkEU8DnJx56faCWd", decimals: 9, is_public: false },
  { symbol: "POLYMARKET", name: "Polymarket", coingeckoId: "polymarket-prestocks", mint: "Pre8AREmFPtoJFT8mQSXQLh56cwJmM7CFDRuoGBZiUP", decimals: 9, is_public: false },
  { symbol: "OURA", name: "Oura", coingeckoId: "oura-prestocks", mint: "Pre9atBqkocK1QngFy7Q7zvyQictEFpXdLi6bZ2qnYy", decimals: 9, is_public: false },
];

export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

/** Tokens still private (playable). */
export const ACTIVE_TOKENS = TOKENS.filter((t) => !t.is_public);
