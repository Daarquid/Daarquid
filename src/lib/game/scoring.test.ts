import { describe, expect, it } from "vitest";
import {
  countTransfers,
  creditPrices,
  liquidityExclusions,
  scoreSquad,
  transferCost,
  twap,
  validateSquad,
  type Squad,
} from "./scoring";
import { openRound, roundAt, roundById } from "./time";

const H = 3600_000;
const base: Squad = {
  picks: [
    { coingeckoId: "a", call: "bull" },
    { coingeckoId: "b", call: "bear" },
    { coingeckoId: "c", call: "bull" },
  ],
  captain: "c",
};
const start = { a: 100, b: 100, c: 100 };

describe("direction", () => {
  it("bull on +4.2% = 42", () => {
    const r = scoreSquad({ ...base, captain: "c" }, { start, end: { a: 104.2, b: 100, c: 100 } });
    expect(r.picks[0].points).toBe(42);
  });
  it("bear on +3% = -30", () => {
    const r = scoreSquad(base, { start, end: { a: 100, b: 103, c: 100 } });
    expect(r.picks[1].points).toBe(-30);
  });
  it("bear on -5% = +50", () => {
    const r = scoreSquad(base, { start, end: { a: 100, b: 95, c: 100 } });
    expect(r.picks[1].points).toBe(50);
  });
});

describe("captain and chips", () => {
  it("captain scores x2", () => {
    const r = scoreSquad(base, { start, end: { a: 100, b: 100, c: 102 } });
    expect(r.picks[2].points).toBe(40);
    expect(r.picks[2].multiplier).toBe(2);
  });
  it("triple captain scores x3", () => {
    const r = scoreSquad({ ...base, chip: "triple_captain" }, { start, end: { a: 100, b: 100, c: 102 } });
    expect(r.picks[2].points).toBe(60);
  });
  it("weekend warrior doubles only the weekend part", () => {
    // +2% Mon-Fri, then +1% (of start) over the weekend
    const r = scoreSquad(
      { ...base, chip: "weekend_warrior" },
      { start, weekend: { a: 102, b: 100, c: 100 }, end: { a: 103, b: 100, c: 100 } },
    );
    expect(r.picks[0].points).toBe(40); // 20 + 2*10
  });
  it("weekend warrior ignored without chip", () => {
    const r = scoreSquad(base, { start, weekend: { a: 102, b: 100, c: 100 }, end: { a: 103, b: 100, c: 100 } });
    expect(r.picks[0].points).toBe(30);
  });
});

describe("cap", () => {
  it("caps each pick at +300", () => {
    const r = scoreSquad(base, { start, end: { a: 150, b: 100, c: 100 } });
    expect(r.picks[0].points).toBe(300);
    expect(r.picks[0].capped).toBe(true);
  });
  it("caps each pick at -300 (after captain)", () => {
    const r = scoreSquad(base, { start, end: { a: 100, b: 100, c: 80 } });
    expect(r.picks[2].points).toBe(-300);
  });
});

describe("transfers", () => {
  it("first squad is free", () => expect(countTransfers(null, base.picks)).toBe(0));
  it("counts swapped companies, not call changes", () => {
    const next = [
      { coingeckoId: "a", call: "bear" as const },
      { coingeckoId: "d", call: "bull" as const },
      { coingeckoId: "e", call: "bull" as const },
    ];
    expect(countTransfers(base.picks, next)).toBe(2);
  });
  it("1 free, then -4 each", () => {
    expect(transferCost(1)).toBe(0);
    expect(transferCost(2)).toBe(4);
    expect(transferCost(3)).toBe(8);
  });
  it("free hit removes hits", () => expect(transferCost(3, "free_hit")).toBe(0));
  it("hit is subtracted from total", () => {
    const r = scoreSquad(base, { start, end: start }, { transferHit: 8 });
    expect(r.total).toBe(-8);
  });
});

describe("TWAP", () => {
  const t = Date.UTC(2026, 11, 14);
  const snaps = [
    { t: t - 7 * H, price: 999 }, // outside window
    ...[6, 5, 4, 3, 2, 1].map((h) => ({ t: t - h * H, price: 100 })),
    { t: t - 0.5 * H, price: 160 }, // late pump
    { t: t + H, price: 500 }, // after
  ];
  it("averages the last 6 hours only", () => {
    expect(twap(snaps, t)).toBeCloseTo((600 + 160) / 7, 6);
  });
  it("a late pump moves TWAP far less than spot", () => {
    expect(twap(snaps, t)!).toBeLessThan(110);
  });
  it("null with no data", () => expect(twap([], t)).toBeNull());
});

describe("liquidity", () => {
  it("excludes tokens under $20K, keeps unknown", () => {
    expect(liquidityExclusions({ a: 19_999, b: 20_000, c: null, d: 5 })).toEqual(["a", "d"]);
  });
  it("excluded picks score 0", () => {
    const r = scoreSquad(base, { start, end: { a: 150, b: 100, c: 100 } }, { excluded: ["a"] });
    expect(r.picks[0].points).toBe(0);
    expect(r.picks[0].excluded).toBe(true);
  });
});

describe("credits & validation", () => {
  it("30-40 range by popularity", () => {
    expect(creditPrices(["a", "b", "c"], { a: 10, b: 5 })).toEqual({ a: 40, b: 35, c: 30 });
    expect(creditPrices(["a", "b"], {})).toEqual({ a: 33, b: 33 });
  });
  it("rejects over budget and bad captain", () => {
    const errs = validateSquad(
      { ...base, captain: "z" },
      { allowed: ["a", "b", "c"], credits: { a: 40, b: 40, c: 40 } },
    );
    expect(errs.length).toBe(2);
  });
  it("accepts a valid squad", () => {
    expect(validateSquad(base, { allowed: ["a", "b", "c"], credits: { a: 33, b: 33, c: 33 } })).toEqual([]);
  });
});

describe("calendar", () => {
  it("global weeks run Monday to Monday UTC", () => {
    const wed = Date.UTC(2026, 11, 9, 15);
    const r = roundAt("global", wed);
    expect(r.id).toBe("gw-2026-12-07");
    expect(openRound("global", wed).id).toBe("gw-2026-12-14");
    expect(roundById("gw-2026-12-07")?.start).toBe(r.start);
  });
  it("sprints are daily", () => {
    expect(openRound("sprint", Date.UTC(2026, 11, 9, 15)).id).toBe("sprint-2026-12-10");
  });
});
