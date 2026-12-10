# STATUS — PreStocks Fantasy League

_Last updated: 2026-12-08_

## Where things run
This build runs in a Claude Code **cloud container** (not on your own computer). Node 22 and git are already
installed here, so you don't need to install anything. Code is pushed to GitHub repo `Daarquid/Daarquid`,
branch `claude/confident-cori-aj01yu`.

## Done
- BRIEF.md saved. GitHub connected; code pushed to `Daarquid/Daarquid` branch `claude/confident-cori-aj01yu`.
- Style chosen: **C · Private Gallery** (white/ink, Instrument Serif + Inter Tight). Preview: https://claude.ai/artifact/BrerkvrjrLrXP69jmsPpzE
- Token list verified (all 7 match CoinGecko + on-chain) → `src/config/tokens.ts`.
- Scoring engine + 24 unit tests (`src/lib/game/scoring.ts`).
- Back end: wallet sign-in (sign a message), CoinGecko data layer, hourly snapshot job `/api/cron/snapshot`, squads, leaderboard, winners, balances (live Token-2022 multiplier), Jupiter Swap API V2 proxy.
- Screens: Landing, Pick squad, My squad (live), Leaderboard + share card, Winners, Buy my squad. Disclaimer on every screen.
- Local end-to-end test passes (`npx tsx scripts/smoke.ts` against `next dev`).

## Next
1. Accounts, one at a time: CoinGecko (asked) → Supabase → Jupiter → Helius → Vercel → wallets → Jupiter referral.
2. Run DB schema on Supabase, deploy to Vercel, set up pg_cron + GitHub Actions backup.
3. Payout script, seed script, README, demo script.

## Wallets (public addresses only)
- Player (testing): `BNm5vuLQPitbSoLi7znUREFAMCwvepkhsp4UWmQgKqYW`
- Treasury (prizes): `6Jgn81kn4cXLN8XbuKnVMia9Bc1Rv8LKMuTM97GBJTBA`

## Live
- Site: https://prestocks-fantasy-league.vercel.app (Vercel project `prestocks-fantasy-league`, deployed from this repo with the Vercel CLI)
- Supabase project `ftsvmmuwbetspyghdthm`; hourly pg_cron job `pfl-hourly-snapshot` (id 2) at :02 UTC.
- GitHub Actions backup `.github/workflows/snapshot.yml`: NOT active yet — needs repo secret `CRON_SECRET` (user adds in GitHub settings) and only runs from the default branch (main).

## Mocked / flags
- `USE_MOCK_DB=1` in `.env.local` → in-memory database (until Supabase keys arrive).
- No CoinGecko key yet → public CoinGecko API (rate-limited); liquidity falls back to GeckoTerminal public API.
- Buy my squad is switched off until `JUPITER_API_KEY` is set.

## Dev notes
- In this cloud container, run the dev server with `NODE_USE_ENV_PROXY=1 npx next dev` (Node fetch must use the proxy).

## Needs you
- CoinGecko Demo key (asked).
- Claim the CoinGecko hackathon Analyst key at https://tally.so/r/4arjxO by **Dec 12** (needs your Superteam Earn profile link).


## 2026-12-08 · $2 buy test, attempt 1
- All 3 swaps returned "Insufficient funds": wallet 9oM6…VQgD had 0 USDC (0.082 SOL). No money moved; the app behaved correctly.
- Added a pre-check: Buy screen shows wallet USDC/SOL (from /api/balances `funds`) and disables Buy when USDC < amount or SOL < 0.02. Deployed.
- Next: the user adds ~$3 USDC to 9oM6…VQgD and retries.

## 2026-12-08 · $2 buy test PASSED ✅
- 3 mainnet swaps (Oura, Anduril, Polymarket), $0.666666 each, all Success; recorded in `purchases`.
  - Oura 5jLFoYfg… · Anduril QDoXwatj… · Polymarket 3825PhjN…
- Referral fee arrived: 0.009999 USDC in fee account 6NQbBJ8q… (3 × 3,333 = 0.5% each).
- Balances are split-adjusted correctly: Oura raw 11,537,130 → 0.02307 shown (×2 multiplier). Total ≈ $1.97 / ₦2,666.
- Part 4 done. Next: CoinGecko Analyst key (by Dec 12), overnight cron re-check, then Part 5 (README, seed, video script).

## 2026-12-08 · Redesign shipped
- C3 Gallery Warm look, light + dark mode (toggle in header), CoinGecko logos on every screen, Anthropic + SpaceX added (pool = 9).
- Design board: https://claude.ai/artifact/BrerkvrjrLrXP69jmsPpzE (C1/C2/C3 row on top).
- Network: coin-images.coingecko.com added to the environment allowlist.

## 2026-12-09 · Members' matchday restyle shipped
- New look on every screen (cream, ink, hairlines, serif titles, pill buttons; green only for positive points + live dot; purple captain badge).
- 21st.dev components: Background Paths (home hero), Tilt Card (pick cards), Number Ticker (prices, credits, live score, rank, squad value), Leaderboard (podium + arrows + pinned you), Confetti (on squad save).

## 2026-12-09 — Spread-out layout + swipe navigation
- Pages now use the full width (max 1280px) instead of a narrow centre column: Pick cards in 3 columns, My squad live/next side by side, Table with controls left and podium right, Buy steps beside the value panel, Winners in 2 columns.
- Header: inline nav pills on desktop + a 6-step progress bar.
- Two-finger trackpad swipe (Mac) or one-finger swipe (phone) moves between pages: Home → Pick → My squad → Table → Winners → Buy. Pages slide in from the swipe direction (off under reduced motion).
- 2026-12-09: Removed the animated background lines from the Home hero (they made Chrome flicker on load); "See this week's companies" button made solid. Headline letter animation kept.
- 2026-12-09: CoinGecko Analyst key installed (.env.local + Vercel production), CG_PLAN=analyst; live pool and cron snapshot verified on pro-api.
- 2026-12-09: Seeded 24 demo managers (gw-2026-12-07 + today's Sprint). New README for judges (rules, CoinGecko endpoints, Solana usage, screenshots in docs/screenshots). 2:11 captioned demo video recorded from the live site (not in the repo; the user uploads it).
- 2026-12-10: Link preview card for X/Twitter etc. (src/app/opengraph-image.tsx + twitter-image.tsx, summary_large_image). Motion: live price ticker under the hero, logos pop in, sections/cards glide in on scroll, page titles and card lists animate in. All transform/opacity only, off under reduced motion.
- 2026-12-10: Demo managers removed from production at the user's request (seed --clear); Table shows an empty-state invite to Pick.
