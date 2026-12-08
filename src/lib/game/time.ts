/** Gameweek calendar. All times UTC, unix ms. */
export type League = "global" | "sprint";

export type Round = { id: string; league: League; start: number; end: number };

const DAY = 24 * 60 * 60 * 1000;
const WEEK = 7 * DAY;

const ymd = (t: number) => new Date(t).toISOString().slice(0, 10);

function mondayOf(t: number): number {
  const d = new Date(t);
  const midnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
  return midnight - dow * DAY;
}

function dayOf(t: number): number {
  const d = new Date(t);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export function roundAt(league: League, t: number): Round {
  if (league === "global") {
    const start = mondayOf(t);
    return { id: `gw-${ymd(start)}`, league, start, end: start + WEEK };
  }
  const start = dayOf(t);
  return { id: `sprint-${ymd(start)}`, league, start, end: start + DAY };
}

/** The round that is running now (locked, scoring live). */
export const liveRound = (league: League, now = Date.now()) => roundAt(league, now);

/** The round you can still pick for; it locks at its start. */
export function openRound(league: League, now = Date.now()): Round {
  const live = roundAt(league, now);
  return roundAt(league, live.end);
}

export function previousRound(league: League, now = Date.now()): Round {
  const live = roundAt(league, now);
  return roundAt(league, live.start - 1);
}

export function roundById(id: string): Round | null {
  const m = /^(gw|sprint)-(\d{4}-\d{2}-\d{2})$/.exec(id);
  if (!m) return null;
  const t = Date.parse(`${m[2]}T00:00:00Z`);
  if (Number.isNaN(t)) return null;
  return roundAt(m[1] === "gw" ? "global" : "sprint", t);
}

export function leagueLabel(l: League) {
  return l === "global" ? "Global league" : "Daily Sprint";
}
