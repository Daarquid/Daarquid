# STATUS — PreStocks Fantasy League

_Last updated: 2026-12-08_

## Where things run
This build runs in a Claude Code **cloud container** (not on your own computer). Node 22 and git are already
installed here, so you don't need to install anything. Code is pushed to GitHub repo `Daarquid/Daarquid`,
branch `claude/confident-cori-aj01yu`.

## Done
- BRIEF.md saved.
- Next.js 16 app created (TypeScript, Tailwind, App Router, `src/`). App name lives in `src/config/app.ts` (`APP_NAME`).
- 3 style directions published for review: https://claude.ai/artifact/BrerkvrjrLrXP69jmsPpzE
- .gitignore covers `.env*` (except `.env.example`) and keypair files.

## Next
1. You pick a style direction (A / B / C or a mix).
2. Network access for the cloud container (CoinGecko, Solana RPC, Jupiter, Vercel, Supabase) — needs your one-click approval.
3. Accounts, one at a time: GitHub (already connected) → CoinGecko → Supabase → Jupiter → Helius → Vercel → wallets → Jupiter referral.
4. Phase 1 build.

## Mocked / flags
(none yet)

## Needs you
- Pick a style.
- Claim the CoinGecko hackathon Analyst key at https://tally.so/r/4arjxO by **Dec 12** (needs your Superteam Earn profile link).
