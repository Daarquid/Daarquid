"use client";
// Background Paths (21st.dev · @kokonutd), restyled for "Members' matchday":
// serif headline on plain cream. The animated background lines were removed (they made Chrome flicker on load);
// the headline still rises in letter by letter, and is still when the phone asks for reduced motion.
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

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
