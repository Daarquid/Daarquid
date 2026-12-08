import "server-only";
import { env } from "./env";

/**
 * CoinGecko client. The key never leaves the server.
 * CG_PLAN=demo    → api.coingecko.com      + x-cg-demo-api-key
 * CG_PLAN=analyst → pro-api.coingecko.com  + x-cg-pro-api-key (hackathon Analyst key)
 * no key          → public API (rate-limited) — dev fallback only
 */
function base() {
  const pro = env.cgPlan === "analyst" || env.cgPlan === "pro";
  if (pro && env.cgKey) return { url: "https://pro-api.coingecko.com/api/v3", header: "x-cg-pro-api-key" };
  return { url: "https://api.coingecko.com/api/v3", header: env.cgKey ? "x-cg-demo-api-key" : "" };
}

const cache = new Map<string, { at: number; data: unknown }>();

export async function cg<T>(path: string, params: Record<string, string | number> = {}, ttlMs = 60_000): Promise<T> {
  const b = base();
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
  const url = `${b.url}${path}${qs ? `?${qs}` : ""}`;
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < ttlMs) return hit.data as T;
  const headers: Record<string, string> = { accept: "application/json" };
  if (b.header) headers[b.header] = env.cgKey;
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers, cache: "no-store" });
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
        continue;
      }
      if (!res.ok) throw new Error(`CoinGecko ${res.status} on ${path}`);
      const data = (await res.json()) as T;
      cache.set(url, { at: Date.now(), data });
      return data;
    } catch (e) {
      lastErr = e;
    }
  }
  if (hit) return hit.data as T; // serve stale rather than nothing
  throw lastErr ?? new Error(`CoinGecko failed on ${path}`);
}

export type Market = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  price_change_percentage_24h: number | null;
  total_volume: number;
  market_cap: number | null;
  last_updated: string;
};

export const markets = (ids: string[]) =>
  cg<Market[]>("/coins/markets", { vs_currency: "usd", ids: ids.join(","), price_change_percentage: "24h,7d" }, 60_000);

export const simplePrice = (ids: string[]) =>
  cg<Record<string, { usd?: number; ngn?: number }>>(
    "/simple/price",
    { ids: ids.join(","), vs_currencies: "usd,ngn" },
    30_000,
  );

/** [timestamp ms, price][] */
export const marketChart = (id: string, days = 7) =>
  cg<{ prices: [number, number][] }>(`/coins/${id}/market_chart`, { vs_currency: "usd", days }, 30 * 60_000);

export const marketChartRange = (id: string, fromMs: number, toMs: number) =>
  cg<{ prices: [number, number][] }>(
    `/coins/${id}/market_chart/range`,
    { vs_currency: "usd", from: Math.floor(fromMs / 1000), to: Math.floor(toMs / 1000) },
    10 * 60_000,
  );

type PoolsResp = { data: { attributes: { name: string; reserve_in_usd: string | null } }[] };

/** Highest single-pool liquidity (USD) for a Solana mint, or null if unknown.
 *  CoinGecko on-chain endpoint first (needs a key); falls back to GeckoTerminal's public API (same data, CoinGecko-owned). */
export async function bestPoolLiquidity(mint: string): Promise<number | null> {
  const best = (r: PoolsResp) => {
    const vals = r.data.map((p) => Number(p.attributes.reserve_in_usd ?? 0)).filter((n) => Number.isFinite(n));
    return vals.length ? Math.max(...vals) : null;
  };
  if (env.cgKey) {
    try {
      return best(await cg<PoolsResp>(`/onchain/networks/solana/tokens/${mint}/pools`, {}, 30 * 60_000));
    } catch {}
  }
  try {
    const r = await fetch(`https://api.geckoterminal.com/api/v2/networks/solana/tokens/${mint}/pools`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (r.ok) return best((await r.json()) as PoolsResp);
  } catch {}
  return null;
}

/** Startup discovery: any PreStocks token we don't list yet. */
export async function discoverNewPreStocks(known: string[]): Promise<{ id: string; name: string }[]> {
  const found = new Map<string, string>();
  try {
    const cat = await cg<Market[]>(
      "/coins/markets",
      { vs_currency: "usd", category: "tokenized-pre-ipo-stocks", per_page: 250 },
      6 * 60 * 60_000,
    );
    for (const c of cat) if (/prestocks/i.test(c.id) || /prestocks/i.test(c.name)) found.set(c.id, c.name);
  } catch {}
  try {
    const s = await cg<{ coins: { id: string; name: string }[] }>("/search", { query: "PreStocks" }, 6 * 60 * 60_000);
    for (const c of s.coins) if (/prestocks/i.test(c.id) || /prestocks/i.test(c.name)) found.set(c.id, c.name);
  } catch {}
  return [...found].filter(([id]) => !known.includes(id)).map(([id, name]) => ({ id, name }));
}
