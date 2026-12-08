# DECISIONS

- **Cloud build environment.** The work runs in a Claude Code cloud container, not on the user's laptop. Node 22 + git are preinstalled; Part 1 step 1 (install Node/git) is not needed.
- **Repository.** Using the GitHub repo already connected to this session (`Daarquid/Daarquid`, branch `claude/confident-cori-aj01yu`) instead of creating a new private repo. Note: this repo is currently **public**; hackathon judges usually need a public repo anyway. Secrets never go in git.
- **Next.js 16** (latest from create-next-app), Tailwind v4, `src/` dir.
- **Token list verified (Dec 8).** All 7 CoinGecko ids exist and their Solana `contract_address` matches the brief's mint exactly. All 9 decimals. Nothing left out. File lives at `src/config/tokens.ts` (the app uses a `src/` folder).
- **All 7 mints are Token-2022 with `scaledUiAmountConfig`** (not just OpenAI). Current on-chain state: OpenAI multiplier 1 → newMultiplier 1.4861347 effective 2026-07-17 (so ×1.486 today); Oura 1 → 2 effective 2026-11-05 (so ×2 today); the rest ×1. Runtime rule: `now >= newMultiplierEffectiveTimestamp ? newMultiplier : multiplier`. They also carry transferFee, transferHook, permanentDelegate and pausable extensions — relevant for Jupiter swaps.
- **Liquidity snapshot (GeckoTerminal, Dec 8):** Neuralink/USDC ~$314K, Anduril/USDC ~$331K, Kalshi/USDC ~$93K, Oura/USDC ~$55K (so Oura currently passes the $20K rule). Checked per gameweek at runtime.
