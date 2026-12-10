# DECISIONS

- **Cloud build environment.** The work runs in a Claude Code cloud container, not on the user's laptop. Node 22 + git are preinstalled; Part 1 step 1 (install Node/git) is not needed.
- **Repository.** Using the GitHub repo already connected to this session (`Daarquid/Daarquid`, branch `claude/confident-cori-aj01yu`) instead of creating a new private repo. Note: this repo is currently **public**; hackathon judges usually need a public repo anyway. Secrets never go in git.
- **Next.js 16** (latest from create-next-app), Tailwind v4, `src/` dir.
- **Token list verified (Dec 8).** All 7 CoinGecko ids exist and their Solana `contract_address` matches the brief's mint exactly. All 9 decimals. Nothing left out. File lives at `src/config/tokens.ts` (the app uses a `src/` folder).
- **All 7 mints are Token-2022 with `scaledUiAmountConfig`** (not just OpenAI). Current on-chain state: OpenAI multiplier 1 → newMultiplier 1.4861347 effective 2026-07-17 (so ×1.486 today); Oura 1 → 2 effective 2026-11-05 (so ×2 today); the rest ×1. Runtime rule: `now >= newMultiplierEffectiveTimestamp ? newMultiplier : multiplier`. They also carry transferFee, transferHook, permanentDelegate and pausable extensions — relevant for Jupiter swaps.
- **Liquidity snapshot (GeckoTerminal, Dec 8):** Neuralink/USDC ~$314K, Anduril/USDC ~$331K, Kalshi/USDC ~$93K, Oura/USDC ~$55K (so Oura currently passes the $20K rule). Checked per gameweek at runtime.
- **Jupiter (read from developers.jup.ag on Dec 8).** Recommended API is **Swap API V2 "Meta-Aggregator"**: `GET https://api.jup.ag/swap/v2/order` (inputMint, outputMint, amount, taker, referralAccount, referralFee) → user signs → `POST https://api.jup.ag/swap/v2/execute` ({signedTransaction, requestId}). Header `x-api-key: JUPITER_API_KEY`. No RPC needed for sending. lite-api not used.
  - Referral fee: Jupiter Referral Program, project `DkiqsTrw1u1bYFumumC7sCG2S8K25qc2vemJFHyW2wJc` (Ultra project). Fee range 50–255 bps; Jupiter keeps 20% of it. Fee mint is chosen by Jupiter's priority list (SOL > stables > …) so for USDC→PreStock swaps it is collected in **USDC** — we only need a USDC referral token account. Supports SPL and Token-2022. If the token account is missing, swaps still work without the fee.
  - We use `referralFee=50` (0.5%, the minimum) by default — env `JUPITER_REFERRAL_FEE_BPS`.
- **Cache Components off.** create-next-app 16.5 enables `cacheComponents`; turned it off (`next.config.ts`) to use the classic, well-understood caching model (route segment `dynamic`/`revalidate`). Less risk for a hackathon.
- **Referral account:** `DohGewvVv7B2RaW4HK5QZvCGDGPPVCKRjLE7eSGgK5yd` (partner = treasury wallet, project = Jupiter Ultra `Dkiq…`). Verified: /order with `referralFee=50` returns `feeBps: 50`, `feeMint: USDC`. Fee accounts exist for USDC and SOL. A first account `658T…` was accidentally created under the "Limit Order" project and is unused (can be closed later to reclaim rent).
- **Demo managers** are stored with ids `demo-xxxxx` (not real wallets): clearly labelled "Demo" on the leaderboard, skipped by the payout script.
- **Free Hit** = no transfer hits that week (we don't auto-revert the squad the week after; simpler and still fair).
- **Sprint** has no chips and no transfers (fresh pick every day).
- **Per-pick cap ±300** is applied to the pick's final contribution (after captain / Weekend Warrior multipliers) — the stricter reading, better for anti-manipulation.
- **Liquidity rule** uses the token's single deepest pool (USD reserve). Unknown liquidity (API failure) does not exclude a token. Exclusions are fixed when the round is created and refreshed at lock.
- **Credits** = 30 + round(10 × picks ÷ most-picked) from the previous round of the same league; 33 for everyone when there is no history. Fixed at round creation so budgets never change under a saved squad.

## 2026-12-08 · Look: C3 "Gallery Warm" + light/dark; pool grows to 9
- User picked C3 (cream paper, pastel cards with ink outlines, pill buttons). Theme lives in CSS variables in globals.css; dark mode follows the phone's setting, and a header toggle saves an override in localStorage (`pfl-theme`), applied before first paint by an inline script.
- Company logos are CoinGecko's token images (coin-images.coingecko.com), stored as `logo` in src/config/tokens.ts and rendered with a plain <img>.
- Added Anthropic (Pren1FvF…) and SpaceX (PreANxuX…) PreStocks: both on CoinGecko, Token-2022 with scaledUiAmount, liquidity ~$210K each, Jupiter routes OK. Rounds created before they joined have no credit price for them → DEFAULT_CREDITS (33).
- Table rows show each manager's three picks as logos (only for rounds that have already locked).

## 2026-12-09 · "Members' matchday" restyle (visual only)
- Light mode only; dark mode and its toggle removed (user's call). Theme lives in src/app/globals.css (palette + shadcn tokens).
- shadcn structure added: components.json, src/lib/utils.ts (cn), src/components/ui/ (button, avatar, background-paths, tilt-card, number-ticker, leaderboard, confetti). Our own helpers moved from components/ui.tsx to components/common.tsx so components/ui/ holds only shadcn-style components.
- 21st.dev components were added from the code the user pasted, not via the CLI, so no 21st.dev API key is stored.
- All animation uses `motion` (motion/react). Background Paths halved to 18 paths per side for Phantom's in-app browser; Tilt Card is flat on touch and reduced motion; tickers render plain text under reduced motion; live prices only roll when they change.
- Leaderboard movement arrows compare with the ranks this phone saw on its last visit (localStorage, baseline refreshed hourly); the API has no previous-rank data and was not changed.
- Disclaimer kept as "Not affiliated with PreStocks · Not financial advice · 18+" (the user's request to say "Built by a PreStocks affiliate" contradicts the brief; flagged to the user).

## 2026-12-09 — Swipe navigation
- SwipeNav listens to horizontal wheel events (trackpad) and touch swipes; vertical scrolling, form fields and horizontally scrollable areas are ignored. 900ms lock stops one swipe skipping two pages.
- `overscroll-behavior-x: none` stops Safari/Chrome's own back/forward gesture from fighting ours.
- Page order lives in src/config/nav.ts so the header and swipe share one list.

## 2026-12-10 — Motion graphics, round 2
- Only opacity/transform animations (CSS keyframes or motion whileInView, once). No animated SVG paths or backdrop blur: those caused the Chrome flicker we removed.
- The ticker is pure CSS (no per-frame JS), pauses on hover, and is static (scrollable) under reduced motion. "Prices by CoinGecko" sits on it.
- Link preview uses Instrument Serif (SIL OFL, licence in assets/fonts/OFL.txt) and the CoinGecko-hosted logos; generated at build time.
