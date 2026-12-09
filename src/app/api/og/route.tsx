import { ImageResponse } from "next/og";
import { APP_NAME, DISCLAIMER } from "@/config/app";

export const runtime = "edge";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const story = sp.get("fmt") !== "post";
  const [W, H] = story ? [1080, 1920] : [1200, 675];
  const rank = (sp.get("rank") ?? "?").slice(0, 6);
  const total = (sp.get("total") ?? "?").slice(0, 7);
  const points = (sp.get("points") ?? "0").slice(0, 7);
  const league = sp.get("league") === "sprint" ? "Daily Sprint" : "Global league";
  const who = (sp.get("w") ?? "").slice(0, 12);
  const big = story ? 420 : 220;
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", background: "#f4efe6", color: "#1a1a1a", padding: story ? 90 : 56, fontFamily: "serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #d9cfbf", paddingBottom: 20, fontSize: story ? 40 : 28 }}>
          <span>{APP_NAME}</span>
          <span style={{ color: "#8a7a5c" }}>{league}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>
          <span style={{ fontSize: story ? 56 : 32, color: "#8a7a5c" }}>{who} is ranked</span>
          <span style={{ fontSize: big, lineHeight: 1, letterSpacing: -8 }}>#{rank}</span>
          <span style={{ fontSize: story ? 56 : 32 }}>of {total} managers · {points} pts</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, borderTop: "1px solid #d9cfbf", paddingTop: 20, fontSize: story ? 30 : 20, color: "#6b5f4b" }}>
          <span>Trading the only live price of OpenAI, Anthropic, SpaceX…</span>
          <span style={{ color: "#8a7a5c" }}>Prices by CoinGecko · {DISCLAIMER}</span>
        </div>
      </div>
    ),
    { width: W, height: H },
  );
}
