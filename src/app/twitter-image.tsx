// The picture X/Twitter, WhatsApp, Telegram etc. show when someone shares the site link.
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ACTIVE_TOKENS } from "@/config/tokens";

export const alt = "PreStocks Fantasy League: a free fantasy league for companies that aren't public yet";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const serif = await readFile(join(process.cwd(), "assets/fonts/InstrumentSerif-Regular.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#f4efe6", color: "#1a1a1a", padding: "56px 72px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 22, letterSpacing: 4, color: "#8a7a5c" }}>
          <span>MEMBERS&apos; MATCHDAY · FREE TO PLAY</span>
          <span style={{ display: "flex", alignItems: "center", gap: 10, color: "#0b3b1f" }}>
            <span style={{ width: 14, height: 14, borderRadius: 99, background: "#00e676" }} />
            LIVE ON SOLANA
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 44, fontFamily: "Instrument Serif", fontSize: 104, lineHeight: 1 }}>
          <span>Fantasy league for companies</span>
          <span>that aren&apos;t public yet</span>
        </div>
        <div style={{ display: "flex", marginTop: 30, fontSize: 30, color: "#6b5f4b" }}>
          Pick 3 · call Bull or Bear · win PreStocks tokens
        </div>
        <div style={{ display: "flex", marginTop: "auto", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 12 }}>
            {ACTIVE_TOKENS.map((t) => (
              <img key={t.coingeckoId} src={`${t.logo}`} width={56} height={56} style={{ borderRadius: 99, border: "2px solid #fbf8f2" }} alt="" />
            ))}
          </div>
          <div style={{ display: "flex", fontFamily: "Instrument Serif", fontSize: 40 }}>PreStocks Fantasy League</div>
        </div>
        <div style={{ display: "flex", marginTop: 22, fontSize: 18, color: "#8a7a5c" }}>
          Prices by CoinGecko · Not affiliated with PreStocks · Not financial advice · 18+
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Instrument Serif", data: serif, style: "normal", weight: 400 }] },
  );
}
