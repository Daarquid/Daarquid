"use client";
// Background Paths (21st.dev · @kokonutd), restyled for "Members' matchday":
// thin ink lines on cream, serif headline, fewer paths so it stays smooth in Phantom's in-app browser,
// and still (no animation) when the phone asks for reduced motion.
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const PATHS_PER_SIDE = 18; // original: 36. Halved for mobile performance.

function FloatingPaths({ position }: { position: number }) {
  const reduce = useReducedMotion();
  const paths = Array.from({ length: PATHS_PER_SIDE }, (_, k) => {
    const i = k * 2; // keep the original spread with half the lines
    return {
      id: i,
      d: `M-${380 - i * 5 * position} -${189 + i * 6}C-${380 - i * 5 * position} -${189 + i * 6} -${312 - i * 5 * position} ${216 - i * 6} ${
        152 - i * 5 * position
      } ${343 - i * 6}C${616 - i * 5 * position} ${470 - i * 6} ${684 - i * 5 * position} ${875 - i * 6} ${684 - i * 5 * position} ${875 - i * 6}`,
      width: 0.4 + i * 0.025,
      duration: 22 + ((i * 7) % 10), // deterministic (same on server and phone)
    };
  });

  return (
    <div className="absolute inset-0 pointer-events-none">
      <svg className="w-full h-full text-ink" viewBox="0 0 696 316" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {paths.map((p) =>
          reduce ? (
            <path key={p.id} d={p.d} stroke="currentColor" strokeWidth={p.width} strokeOpacity={0.05 + p.id * 0.012} />
          ) : (
            <motion.path
              key={p.id}
              d={p.d}
              stroke="currentColor"
              strokeWidth={p.width}
              strokeOpacity={0.05 + p.id * 0.012}
              initial={{ pathLength: 0.3, opacity: 0.6 }}
              animate={{ pathLength: 1, opacity: [0.3, 0.6, 0.3], pathOffset: [0, 1, 0] }}
              transition={{ duration: p.duration, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
            />
          ),
        )}
      </svg>
    </div>
  );
}

export function BackgroundPaths({
  title = "Background Paths",
  eyebrow,
  children,
  className,
}: {
  title?: string;
  eyebrow?: ReactNode;
  /** Shown under the headline (copy, buttons). */
  children?: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const words = title.split(" ");

  return (
    <div className={cn("relative w-full flex items-center justify-center overflow-hidden bg-paper", className)}>
      <div className="absolute inset-0">
        <FloatingPaths position={1} />
        <FloatingPaths position={-1} />
      </div>

      <div className="relative z-10 w-full px-4 sm:px-6 text-center">
        <motion.div
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2 }}
          className="max-w-4xl mx-auto"
        >
          {eyebrow && <div className="eyebrow mb-5">{eyebrow}</div>}
          <h1 className="font-serif text-[52px] sm:text-[84px] lg:text-[104px] leading-[0.98] mb-6 text-ink text-balance">
            {words.map((word, wi) => (
              <span key={wi} className="inline-block mr-[0.22em] last:mr-0">
                {word.split("").map((letter, li) =>
                  reduce ? (
                    <span key={li} className="inline-block">
                      {letter}
                    </span>
                  ) : (
                    <motion.span
                      key={li}
                      initial={{ y: 60, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: wi * 0.08 + li * 0.02, type: "spring", stiffness: 150, damping: 25 }}
                      className="inline-block"
                    >
                      {letter}
                    </motion.span>
                  ),
                )}
              </span>
            ))}
          </h1>
          {children}
        </motion.div>
      </div>
    </div>
  );
}
