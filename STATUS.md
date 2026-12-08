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

## Mocked / flags
- `USE_MOCK_DB=1` in `.env.local` → in-memory database (until Supabase keys arrive).
- No CoinGecko key yet → public CoinGecko API (rate-limited); liquidity falls back to GeckoTerminal public API.
- Buy my squad is switched off until `JUPITER_API_KEY` is set.

## Dev notes
- In this cloud container, run the dev server with `NODE_USE_ENV_PROXY=1 npx next dev` (Node fetch must use the proxy).

## Needs you
- CoinGecko Demo key (asked).
- Claim the CoinGecko hackathon Analyst key at https://tally.so/r/4arjxO by **Dec 12** (needs your Superteam Earn profile link).
