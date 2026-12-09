# PreStocks Fantasy League

**A free-to-play fantasy league for companies that aren't public yet.**

OpenAI, Anthropic, SpaceX, Neuralink and other private companies have no stock market. Their tokenized
[PreStocks](https://prestocks.com) on Solana are the only live price anywhere. This app turns those prices
into a weekly fantasy game: pick three companies, call **Bull** or **Bear**, choose a captain, and score
from how they actually move.

- **Live app:** https://prestocks-fantasy-league.vercel.app
- **Hackathon:** CoinGecko API × Superteam "Long Tail", Consumer Apps track

![Home](docs/screenshots/home.png)

## How the game works

| | |
|---|---|
| **Pick 3** | Choose 3 of the 9 companies in this week's pool within a 100-credit budget. |
| **Bull or Bear** | Call each pick up or down. 10 points per 1% move in your direction (Bear flips the sign). Each pick is capped at ±300. |
| **Captain** | Your captain scores double (triple with the Triple Captain chip). |
| **Chips** | Triple Captain, Weekend Warrior (weekend moves count double), Free Hit (change your squad with no transfer penalty that week). |
| **Two leagues** | *Global*: Monday–Monday gameweeks. *Daily Sprint*: a fresh 24-hour round every day. |
| **Prizes** | Weekly top 3 win PreStocks tokens, paid on-chain to their wallets. No purchase needed to play or win. |
| **Buy your squad** | Optional: buy the 3 tokens you picked in one tap. |

![Pick your squad](docs/screenshots/pick.png)

## How the CoinGecko API is used

CoinGecko is the game's referee: every price a player sees, and every price that decides a score, comes from it.
All calls run on the server, so the API key is never sent to the browser
([`src/lib/coingecko.ts`](src/lib/coingecko.ts)). The app runs on the Analyst plan (`pro-api.coingecko.com`).

| Endpoint | What it powers |
|---|---|
| `/coins/markets` | The pool: live price, 24h and 7-day change, 7-day sparkline, volume. Also used to spot new PreStocks listings. |
| `/simple/price` | Quick live price refresh, the hourly price snapshots, and the dollar value of a player's PreStocks on the Buy screen. |
| `/coins/{id}/market_chart/range` | Back-fills a round's official start and end prices if an hourly snapshot was ever missed. |
| `/onchain/networks/solana/tokens/{mint}/pools` | On-chain liquidity check. A company needs at least $20k of pool liquidity to be in the pool that week, so thin markets can't be gamed. |

**Fair scoring:** an hourly job saves every company's CoinGecko price to the database. A round's start and end prices
are the **6-hour time-weighted average** of those snapshots, not one tick, so a single spike can't decide a week.
The scoring rules are plain functions with unit tests ([`src/lib/game/scoring.ts`](src/lib/game/scoring.ts)).

"Prices by CoinGecko" is shown next to every price in the app.

## How Solana is used

- **Sign in with your wallet.** Players sign a one-time message with Phantom (no transaction, no fee) to prove they own the wallet.
- **PreStocks are Solana tokens (Token-2022).** The app reads balances directly from Solana, including each token's scaled-amount multiplier, so share splits show correctly.
- **Buy your squad in one tap.** The Buy screen splits a USDC amount across your 3 picks and swaps through **Jupiter**. You approve once in Phantom; the app never holds your funds.
- **On-chain prizes.** Weekly winners receive PreStocks tokens sent to their wallet. Each payout links to the Solana transaction on the Winners page.

![Standings](docs/screenshots/table.png)

## Built with

Next.js (App Router) · TypeScript · Tailwind CSS · Supabase (Postgres + hourly job) · Solana web3.js · Phantom ·
Jupiter Swap API · CoinGecko API · Vercel. Motion via `motion` and `canvas-confetti`, and it respects "reduce motion".

<img src="docs/screenshots/mobile-pick.png" alt="Pick screen on a phone" width="300" />

## Run it yourself

```bash
npm install
cp .env.example .env.local   # then fill in your own keys
npm run dev
```

Useful scripts: `npm test` (scoring tests), `npm run seed -- --count 24` (demo players), `npm run seed -- --clear`.

Demo players are labelled **Demo** on the Table and can never receive prizes.

## Disclaimer

Not affiliated with PreStocks · Not financial advice · 18+. Tokenized shares by PreStocks, prices by CoinGecko, swaps by Jupiter.
