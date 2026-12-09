"use client";
// Leaderboard (21st.dev · @klyv-ui), restyled for "Members' matchday" with a staggered reveal
// (skipped when the phone asks for reduced motion).
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "./leaderboard-utils/cn";
import { Avatar } from "./leaderboard-utils/avatar";
import { VisuallyHidden } from "./leaderboard-utils/visually-hidden";

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  /** Avatar image. Initials are drawn without it. */
  avatar?: string;
  /** Secondary line under the name. */
  detail?: ReactNode;
  /** Last period's rank, for the movement arrow. `'new'` for a first appearance. */
  previousRank?: number | "new";
}

export interface LeaderboardProps {
  entries: LeaderboardEntry[];
  limit?: number;
  currentUserId?: string;
  podium?: boolean;
  formatScore?: (score: number) => string;
  unit?: string;
  label: string;
  className?: string;
}

interface LeaderboardRanked extends LeaderboardEntry {
  rank: number;
}

function Movement({ entry }: { entry: LeaderboardRanked }) {
  const { previousRank, rank } = entry;
  if (previousRank === undefined) return null;
  if (previousRank === "new") {
    return <span className="rounded-full bg-accent-soft px-1.5 py-px text-[10px] font-bold uppercase text-ink">New</span>;
  }
  const delta = previousRank - rank;
  if (delta === 0) {
    return (
      <span className="text-[11px] font-bold text-ink-faint">
        <span aria-hidden="true">–</span>
        <VisuallyHidden>no change</VisuallyHidden>
      </span>
    );
  }
  const up = delta > 0;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[11px] font-bold tabular-nums", up ? "text-success" : "text-danger")}>
      <svg viewBox="0 0 10 10" width={9} height={9} aria-hidden="true" className={cn(!up && "rotate-180")}>
        <path d="M5 1.5L9 7.5H1z" fill="currentColor" />
      </svg>
      <span aria-hidden="true">{Math.abs(delta)}</span>
      <VisuallyHidden>
        {up ? "up" : "down"} {Math.abs(delta)} {Math.abs(delta) === 1 ? "place" : "places"}
      </VisuallyHidden>
    </span>
  );
}

const PODIUM = [
  { place: 2, height: "h-16", order: "order-1" },
  { place: 1, height: "h-24", order: "order-2" },
  { place: 3, height: "h-12", order: "order-3" },
];

export function Leaderboard({
  entries,
  limit = 10,
  currentUserId,
  podium = false,
  formatScore = (score) => score.toLocaleString(),
  unit = "points",
  label,
  className,
}: LeaderboardProps) {
  const reduce = useReducedMotion();
  const sorted = [...entries].sort((a, b) => b.score - a.score);
  const ranked: LeaderboardRanked[] = sorted.map((entry, index) => ({
    ...entry,
    rank: index > 0 && sorted[index - 1].score === entry.score ? 0 : index + 1,
  }));
  ranked.forEach((entry, index) => {
    if (entry.rank === 0) entry.rank = ranked[index - 1].rank;
  });

  const top = ranked.slice(0, limit);
  const onPodium = podium && top.length >= 3 ? top.slice(0, 3) : [];
  const listed = top.slice(onPodium.length);
  const me = currentUserId ? ranked.find((entry) => entry.id === currentUserId) : undefined;
  const pinned = me && !top.includes(me) ? me : undefined;

  const reveal = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { delay: 0.25 + i * 0.045, type: "spring" as const, stiffness: 220, damping: 26 },
        };

  const row = (entry: LeaderboardRanked, i: number) => {
    const mine = entry.id === currentUserId;
    return (
      <motion.li
        key={entry.id}
        {...reveal(i)}
        aria-current={mine ? "true" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-[var(--radius-glyph)] px-3 py-2.5",
          mine ? "bg-accent-soft ring-1 ring-ink" : "hover:bg-surface-sunken",
        )}
      >
        <span className="w-6 shrink-0 text-right font-serif text-[20px] tabular-nums text-ink-soft">
          <VisuallyHidden>Rank </VisuallyHidden>
          {entry.rank}
        </span>
        <Avatar name={entry.name} src={entry.avatar} size="sm" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[14px] font-semibold text-ink">
            {entry.name}
            {mine && <span className="ml-1.5 text-[11px] font-semibold text-ink-soft">(you)</span>}
          </span>
          {entry.detail && <span className="truncate text-[11px] font-medium text-ink-faint">{entry.detail}</span>}
        </span>
        <span className="w-8 shrink-0 text-right">
          <Movement entry={entry} />
        </span>
        <span className="min-w-[56px] shrink-0 text-right text-[14px] font-bold tabular-nums text-ink">
          {formatScore(entry.score)}
          <VisuallyHidden> {unit}</VisuallyHidden>
        </span>
      </motion.li>
    );
  };

  return (
    <div className={cn("flex w-full flex-col gap-3", className)}>
      {onPodium.length > 0 && (
        <ol aria-label={`${label}, top ${onPodium.length}`} className="flex items-end justify-center gap-2 pt-2">
          {onPodium.map((entry, index) => {
            const slot = PODIUM.find((item) => item.place === index + 1)!;
            const mine = entry.id === currentUserId;
            return (
              <motion.li
                key={entry.id}
                {...(reduce
                  ? {}
                  : {
                      initial: { opacity: 0, y: 40 },
                      animate: { opacity: 1, y: 0 },
                      transition: { delay: [0.15, 0, 0.3][index], type: "spring" as const, stiffness: 160, damping: 18 },
                    })}
                aria-current={mine ? "true" : undefined}
                className={cn("flex w-[31%] max-w-[140px] flex-col items-center gap-1.5", slot.order)}
              >
                <Avatar name={entry.name} src={entry.avatar} size={index === 0 ? "lg" : "md"} ring={mine} />
                <span className="w-full truncate text-center text-[12px] font-semibold text-ink">
                  <VisuallyHidden>Rank {entry.rank}, </VisuallyHidden>
                  {entry.name}
                </span>
                <span className="text-[12px] font-bold tabular-nums text-ink-soft">
                  {formatScore(entry.score)}
                  <VisuallyHidden> {unit}</VisuallyHidden>
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex w-full items-start justify-center rounded-t-[var(--radius-glyph)] pt-2 font-serif text-[26px]",
                    slot.height,
                    index === 0 ? "bg-accent text-accent-ink" : "bg-surface-muted text-ink-soft",
                  )}
                >
                  {entry.rank}
                </span>
              </motion.li>
            );
          })}
        </ol>
      )}

      {listed.length > 0 && (
        <ol aria-label={label} className="flex flex-col gap-0.5">
          {listed.map((e, i) => row(e, i))}
        </ol>
      )}

      {pinned && (
        <ol aria-label="Your position" className="border-t border-dashed border-line-strong pt-2">
          {row(pinned, listed.length)}
        </ol>
      )}
    </div>
  );
}

export default Leaderboard;
