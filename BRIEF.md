# BRIEF (original first message, saved verbatim)

I'm entering a Solana hackathon: CoinGecko API x Superteam "Long Tail", Consumer Apps track. Submissions close Dec 15, 2026 at 23:59 UTC. I want you to build the whole app described in the BUILD BRIEF at the bottom of this message, deploy it, and help me test and submit it.

FIRST THING: save this entire message as BRIEF.md in the project folder, so you (or a new session) can always re-read it.

==================================================
ABOUT ME (read this before anything else)

I am NOT a developer. I'm a designer and a crypto user. So:

* Do ALL the technical work yourself: create folders, install tools and packages, write all the code, run commands, fix errors, use git, run database setup, and deploy.
* Only stop when something truly needs me: creating an account, logging in through a browser, copying a key, approving something in my wallet, or testing on my phone.
* When you need me, give me ONE task at a time as numbered steps in plain English. Tell me which website to open, what to click, what I should see on screen, and exactly what to copy back to you. Then wait for my reply.
* Don't use technical words without a one-line plain explanation.
* When I paste a key, put it in the right place yourself (.env.local for local, Vercel env vars for the live site). Never print my keys back to me in full.
* NEVER ask me for a wallet private key or seed phrase. Only public wallet addresses.
* If something breaks, fix it yourself. Only tell me about an error if you need me to do something about it.
* Keep a running progress log in STATUS.md (what's done, what's next, what's mocked, what you need from me). If this session ends, a new session must be able to continue by reading BRIEF.md and STATUS.md.
* If I say "later" to any account or key, build with a fake/mock version with the same shape behind a flag, keep going, and remind me before deploy.

==================================================
PART 1 - SET UP MY COMPUTER AND ACCOUNTS (guided)

1. Check what's installed on my computer: Node.js (version 20 or newer) and git. If anything is missing, walk me through installing it for my operating system, then check it worked.
2. Create the project folder and the Next.js app (TypeScript, Tailwind, App Router). Put the app name in ONE config constant (working name: "PreStocks Fantasy League") so I can rename it in one line later.
3. Design check: I'm a designer, so before building screens, make one local preview page showing 3 clearly different, premium visual style directions for the app (colours, fonts, card style, how a company card and the leaderboard would look). Tell me how to open it in my browser. I'll pick one (or mix), and you use that style everywhere. Mobile-first.
4. Walk me through these accounts ONE AT A TIME. For each one, tell me exactly what you need back:
   a. GitHub: an account. Log in with the GitHub CLI (gh) through the browser, then create a private repo yourself.
   b. CoinGecko: a free Demo API key from the CoinGecko developer dashboard. ALSO remind me to claim the free hackathon Analyst key through the form at https://tally.so/r/4arjxO (it needs my Superteam Earn profile link), by Dec 12 at the latest. When I get it, switch CG_PLAN from demo to analyst.
   c. Supabase: a new free project. You need the project URL, anon key, service_role key and the database connection string (tell me exactly where each one is on the dashboard).
   d. Jupiter: a free API key from https://portal.jup.ag
   e. Helius: a free account and RPC URL (for reading Solana token data reliably).
   f. Vercel: log in with the Vercel CLI through the browser. You create and link the project yourself.
   g. Wallets: I'll make two Phantom wallets, a "player" wallet for testing and a "treasury" wallet for prizes. I give you their PUBLIC addresses only.
   h. Jupiter referral fee: follow Jupiter's current docs to set up the referral/fee account for "Buy my squad", and tell me in plain steps if I need to do anything with my wallet.

==================================================
PART 2 - BUILD (work on your own, don't stop to ask)

Build everything in the BUILD BRIEF below. Make sensible calls yourself and write them in DECISIONS.md.

These OVERRIDES win over anything in the brief:

1. Disclaimer on every screen: "Not affiliated with PreStocks" · "Not financial advice" · "18+".
2. Hourly price job: Vercel's free (Hobby) plan only allows cron jobs once a day, and an hourly cron fails to deploy. So build the snapshot job as a protected route (/api/cron/snapshot, checked with a CRON_SECRET header). Trigger it every hour from Supabase pg_cron + pg_net (write the SQL to supabase/cron.sql and run it yourself through the connection string if you can). Add a GitHub Actions scheduled workflow as a backup. A daily Vercel cron is fine only as a backfill.
3. Jupiter: lite-api.jup.ag is being phased out. Before writing swap code, read Jupiter's CURRENT developer docs. Use api.jup.ag with the x-api-key header (JUPITER_API_KEY), the swap endpoint the docs currently recommend, and their current method for referral fees and Token-2022 tokens.
4. Secrets: the treasury payout script runs only on my computer. It reads a keypair FILE PATH from env, and I create that file myself following your plain steps. It is never deployed, never committed, never shown to you. Make sure .gitignore covers it and .env.local.

How to work:

* Before building features, check every CoinGecko id and mint in the brief against the live API and on-chain. Write the verified list to config/tokens.ts with the is_public flag. If anything doesn't match, leave it out and note it in DECISIONS.md.
* Check each mint on-chain for the Token-2022 scaledUiAmount extension and read the multiplier at runtime. Never hardcode it.
* Build in phases following the brief's build order. After each phase: run typecheck, lint and tests, fix anything that fails, make a git commit with a clear message, and update STATUS.md.
* The scoring engine is pure TypeScript with unit tests covering: Bull/Bear direction, captain x2, Triple Captain x3, Weekend Warrior (Saturday/Sunday UTC moves doubled), Free Hit, the +/-300 cap per pick, transfer hits (-4), the 6-hour TWAP from hourly snapshots, and the $20K liquidity exclusion.
* Must work inside Phantom's in-app browser on a phone: sign in by signing a message, no popup-based flows.
* Show "Prices by CoinGecko" next to every price. Keep the CoinGecko key server-side only.
* If time runs short, cut in this order: private leagues, then chips, then the share card. NEVER cut: squad picking, live CoinGecko scoring, leaderboard, Buy my squad, README.

==================================================
PART 3 - GO LIVE (guided where needed)

1. Push the code to GitHub and deploy to Vercel. Set all environment variables on Vercel yourself with the CLI.
2. Set up the database tables and the hourly price job. Then prove it's working: show me that price snapshots are being saved every hour.
3. Give me the live link.

==================================================
PART 4 - TEST WITH ME

1. Give me a simple checklist to test on my phone in Phantom's browser, one screen at a time, telling me what I should see on each.
2. Walk me through testing "Buy my squad" myself with $2 of USDC on mainnet.
3. Fix everything I report, redeploy, and tell me when to re-test.

==================================================
PART 5 - SUBMISSION PREP

1. Write the README as described in the brief.
2. Seed a test league with a few fake wallets and scored squads so the leaderboard looks alive in the demo.
3. Write me a 3-minute demo video script with a shot list (what to show on screen, what to say), and the short project description for the Superteam Earn submission form.
4. Final STATUS.md with anything left for me to do before submitting.

==================================================
BUILD BRIEF: PreStocks Fantasy League

WHAT IT IS
Fantasy Premier League, but for private companies. Players build a weekly squad from PreStocks tokens (tokenized pre-IPO stocks on Solana) and score points from how the prices move. The hook: these companies have no stock market. The on-chain PreStocks price is the only live price for OpenAI, Neuralink or Kalshi anywhere, and it moves 24/7, weekends included. Free to play. Top players win real PreStocks tokens paid to their wallets.

THE TOKEN POOL (CoinGecko id, Solana mint, all 9 decimals)

* OpenAI: openai-prestocks-2, PreweJYECqtQwBtpxHL171nL2K6umo692gTm7Q3rpgF
* Neuralink: neuralink-prestocks, PrekqLJvJ3qVdXmBGDiexvwUTF4rLFDa6HWS4HJbw9S
* Anduril: anduril-prestocks-2, PresTj4Yc2bAR197Er7wz4UUKSfqt6FryBEdAriBoQB
* Kalshi: kalshi-prestocks, PreLWGkkeqG1s4HEfFZSy9moCrJ7btsHuUtfcCeoRua
* Figure AI: figure-ai-prestocks, PreZad18qfPtbxNpMtMuAuX2zVpvkEU8DnJx56faCWd
* Polymarket: polymarket-prestocks, Pre8AREmFPtoJFT8mQSXQLh56cwJmM7CFDRuoGBZiUP
* Oura: oura-prestocks, Pre9atBqkocK1QngFy7Q7zvyQictEFpXdLi6bZ2qnYy
USDC mint: EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v

Do NOT include Anthropic or SpaceX; those companies are public now. Keep all tokens in a config file with an "is_public" flag so any company that IPOs can be switched off in one line. On startup, also check the CoinGecko "tokenized-pre-ipo-stocks" category and a search for "PreStocks", and log any new PreStocks token so I can add it.

HOW THE GAME WORKS

* Squad: each gameweek you pick 3 companies from the pool with a budget of 100 credits. For each pick you make a call: Bull (you think it goes up) or Bear (you think it goes down). Since the pool is small, the Bull/Bear call is what makes every squad different and makes it a skill game.
* Credits: each company has a credit price based on how popular it was last week (more managers picked it = higher price). Start everyone at 30 to 40 credits so you can't just take the 3 most popular.
* Captain: one pick is your captain and scores double.
* Gameweek: Monday 00:00 UTC to Sunday 23:59 UTC. Squads lock at the deadline. Weekends count.
* Scoring: 10 points for every 1% move in the direction you called. Bull on OpenAI and it goes +4.2% = 42 points. Bear on Kalshi and it goes +3% = minus 30 points.
* Transfers: 1 free change a week; each extra one costs 4 points.
* Chips, each used once a season:
  * Triple Captain: captain scores x3
  * Weekend Warrior: weekend moves count double
  * Free Hit: unlimited changes for one week
* Demo mode: also run a 24-hour "Daily Sprint" league with the same rules, so the judges can see a full round finish in the demo.

HOW PEOPLE WIN (v1)

1. Free global league: free entry, weekly prizes paid in PreStocks tokens from a sponsor-funded treasury wallet (for example 1st place $50 of OpenAI tokens, 2nd $25, 3rd $10). No purchase needed to play or win. For the hackathon, a payout script I run from the treasury wallet on my own computer is fine, with the transaction links shown on a "Winners" page.
2. "Buy my squad": one tap buys your Bull picks as real PreStocks tokens through Jupiter, split equally across picks (min $2, max $100 USDC). This is the business model: add a Jupiter referral fee. Show the live value in USD and NGN afterwards. 18+ and not for US persons on this button (show a clear confirmation the user must tick).
3. Stretch goal only, if everything else is done: private USDC leagues with friends on devnet, an escrow program holding entries, winner takes the pot. Label it clearly as devnet and "where permitted". Skip it if time is short.

ANTI-CHEAT (important; these tokens trade thin)

* Score with CoinGecko prices only (aggregated across pools), never one pool's price.
* The start and end price for each gameweek is a TWAP: the average of hourly CoinGecko prices over the last 6 hours before lock and before the end. One Sunday-night pump can't win the week.
* Any token whose pool liquidity drops below $20K is left out of the pool for that gameweek (check through CoinGecko/GeckoTerminal pool data). Oura is very thin right now and will probably be left out until it grows.
* Cap each pick at plus or minus 300 points per gameweek.
* One squad per wallet; sign in by signing a message with the wallet.

STACK

* Next.js + Tailwind on Vercel.
* Solana wallet adapter, Phantom first; must work in the Phantom mobile in-app browser.
* Supabase (Postgres) for users, squads, leagues and price snapshots.
* Hourly price snapshots (see the override above: Supabase pg_cron calls a protected route, not Vercel cron).
* CoinGecko key stays server-side in env.
* Jupiter API for swaps (current api.jup.ag endpoints with an API key; see the override above).
* Mainnet with tiny amounts for Buy my squad.

COINGECKO ENDPOINTS

* /coins/markets?vs_currency=usd&ids=... for price, 24h change, volume and images on the pick screen
* /simple/price?ids=...&vs_currencies=usd,ngn for live values and naira
* /coins/{id}/market_chart?vs_currency=usd&days=7 for the sparkline on each company card
* /coins/{id}/market_chart/range for the exact gameweek start and end TWAP, and to backfill missed snapshots
* /onchain/networks/solana/tokens/{mint}/pools for pool liquidity in the anti-cheat check
Show "Prices by CoinGecko" next to every price.

BIG GOTCHA
OpenAI is a Token-2022 token with a scaled UI multiplier (about x1.486 after a split). Check every mint for the scaledUiAmount extension (Oura may have one too). For Buy my squad and wallet balances, raw amounts must be multiplied by the current multiplier, or values show wrong. Don't hardcode it. Scoring uses CoinGecko prices, so it's not affected.

SCREENS

1. Landing: "Fantasy league for companies that aren't public yet", connect wallet.
2. Pick squad: company cards with credit price, 7-day sparkline, 24h move, Bull/Bear toggle, captain badge, budget bar.
3. My squad live: points updating hourly, countdown to lock and to gameweek end.
4. Leaderboard: global and Daily Sprint, plus a share card of your rank for X, TikTok and Reels.
5. Winners: past winners with payout transaction links.
6. Buy my squad: confirm screen with amounts, Jupiter swap, result in USD and NGN.
Every screen: "Not affiliated with PreStocks" · "Not financial advice" · "18+".

BUILD ORDER (phases)

1. Project skeleton, wallet sign-in, CoinGecko data layer, token config, hourly price snapshots running.
2. Pick squad screen with live prices, credits, Bull/Bear, captain, budget rules, squad lock.
3. Scoring engine with TWAP, caps and liquidity rule; live squad screen; leaderboard; Daily Sprint.
4. Buy my squad with Jupiter and the multiplier fix; chips; transfers.
5. Winners page and payout script; share card; disclaimers; mobile Phantom bug check.
6. Only if all of the above works: devnet private leagues.
7. README with setup, .env.example, "How CoinGecko API is used" and "How Solana is used", plus 2 to 4 screenshots.

MY TIMELINE

* Dec 8: setup + as much of the build as possible.
* Dec 9 to 12: finish the build, deploy, test on my phone, fix bugs. Claim the Analyst key by Dec 12.
* Dec 13: README, seed test league.
* Dec 14: record and edit the 3-minute demo video.
* Dec 15: buffer, final deploy, submit before 23:59 UTC.
