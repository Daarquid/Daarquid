/** End-to-end smoke test against a running server: sign in with a throwaway key, save squads, read them back. */
import nacl from "tweetnacl";
import bs58 from "bs58";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";

async function main() {
  const kp = nacl.sign.keyPair();
  const wallet = bs58.encode(kp.publicKey);
  const n = await fetch(`${BASE}/api/auth/nonce`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ wallet }) }).then((r) => r.json());
  const sig = bs58.encode(nacl.sign.detached(new TextEncoder().encode(n.message), kp.secretKey));
  const v = await fetch(`${BASE}/api/auth/verify`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ wallet, token: n.token, signature: sig }) });
  const cookie = v.headers.get("set-cookie")!.split(";")[0];
  console.log("sign-in", v.status);
  const H = { "content-type": "application/json", cookie };
  const bad = await fetch(`${BASE}/api/auth/verify`, { method: "POST", headers: H, body: JSON.stringify({ wallet, token: n.token, signature: bs58.encode(new Uint8Array(64)) }) });
  console.log("bad signature rejected", bad.status === 401);
  for (const league of ["global", "sprint"]) {
    const save = await fetch(`${BASE}/api/squad`, {
      method: "POST",
      headers: H,
      body: JSON.stringify({
        league,
        picks: [
          { coingeckoId: "openai-prestocks-2", call: "bull" },
          { coingeckoId: "kalshi-prestocks", call: "bear" },
          { coingeckoId: "neuralink-prestocks", call: "bull" },
        ],
        captain: "openai-prestocks-2",
        chip: league === "global" ? "triple_captain" : null,
      }),
    });
    console.log(league, "save", save.status, await save.json());
    const me = await fetch(`${BASE}/api/squad?league=${league}`, { headers: H }).then((r) => r.json());
    console.log(league, "saved squad", me.open.squad?.picks?.length, "chips", me.chipsUsed);
  }
  const over = await fetch(`${BASE}/api/squad`, { method: "POST", headers: H, body: JSON.stringify({ league: "global", picks: [{ coingeckoId: "openai-prestocks-2", call: "bull" }, { coingeckoId: "openai-prestocks-2", call: "bull" }, { coingeckoId: "kalshi-prestocks", call: "bull" }], captain: "x" }) });
  console.log("invalid squad rejected", over.status, (await over.json()).error);
  const lb = await fetch(`${BASE}/api/leaderboard?league=global&round=live`, { headers: H }).then((r) => r.json());
  console.log("leaderboard", lb.round.id, lb.total);
}
main();
