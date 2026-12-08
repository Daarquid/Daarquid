/**
 * Verified token pool (Anthropic + SpaceX added 2026-12-08; checked against CoinGecko /coins/{id}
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
  /** Token logo hosted by CoinGecko (same image as on coingecko.com). */
  logo: string;
};

const CG = "https://coin-images.coingecko.com/coins/images/";

export const TOKENS: PoolToken[] = [
  { symbol: "OPENAI", name: "OpenAI", coingeckoId: "openai-prestocks-2", mint: "PreweJYECqtQwBtpxHL171nL2K6umo692gTm7Q3rpgF", decimals: 9, is_public: false, logo: CG + "69480/large/openai.png" },
  { symbol: "NEURALINK", name: "Neuralink", coingeckoId: "neuralink-prestocks", mint: "PrekqLJvJ3qVdXmBGDiexvwUTF4rLFDa6HWS4HJbw9S", decimals: 9, is_public: false, logo: CG + "68044/large/neuralink.png" },
  { symbol: "ANDURIL", name: "Anduril", coingeckoId: "anduril-prestocks-2", mint: "PresTj4Yc2bAR197Er7wz4UUKSfqt6FryBEdAriBoQB", decimals: 9, is_public: false, logo: CG + "69478/large/anduril.png" },
  { symbol: "KALSHI", name: "Kalshi", coingeckoId: "kalshi-prestocks", mint: "PreLWGkkeqG1s4HEfFZSy9moCrJ7btsHuUtfcCeoRua", decimals: 9, is_public: false, logo: CG + "102172153/large/kalshi.png" },
  { symbol: "FIGURE", name: "Figure AI", coingeckoId: "figure-ai-prestocks", mint: "PreZad18qfPtbxNpMtMuAuX2zVpvkEU8DnJx56faCWd", decimals: 9, is_public: false, logo: CG + "68032/large/figure.png" },
  { symbol: "POLYMARKET", name: "Polymarket", coingeckoId: "polymarket-prestocks", mint: "Pre8AREmFPtoJFT8mQSXQLh56cwJmM7CFDRuoGBZiUP", decimals: 9, is_public: false, logo: CG + "102172152/large/polymarket.png" },
  { symbol: "ANTHROPIC", name: "Anthropic", coingeckoId: "anthropic-prestocks-2", mint: "Pren1FvFX6J3E4kXhJuCiAD5aDmGEb7qJRncwA8Lkhw", decimals: 9, is_public: false, logo: CG + "69479/large/anthropic.png" },
  { symbol: "SPACEX", name: "SpaceX", coingeckoId: "spacex-prestocks-2", mint: "PreANxuXjsy2pvisWWMNB6YaJNzr7681wJJr2rHsfTh", decimals: 9, is_public: false, logo: CG + "69481/large/spacex.png" },
  { symbol: "OURA", name: "Oura", coingeckoId: "oura-prestocks", mint: "Pre9atBqkocK1QngFy7Q7zvyQictEFpXdLi6bZ2qnYy", decimals: 9, is_public: false, logo: CG + "102179724/large/oura.png" },
];

export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

/** Tokens still private (playable). */
export const ACTIVE_TOKENS = TOKENS.filter((t) => !t.is_public);
