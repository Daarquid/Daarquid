"use client";
// Fades and lifts its content in the first time it scrolls into view. Only opacity/transform are animated,
// so it stays smooth on phones and in Phantom's in-app browser. Plain, still content when reduced motion is on.
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export function Reveal({ children, delay = 0, y = 28, className, as = "div" }: {
  children: ReactNode; delay?: number; y?: number; className?: string; as?: "div" | "section" | "li";
}) {
  const reduce = useReducedMotion();
  const M = motion[as];
  if (reduce) { const T = as; return <T className={className}>{children}</T>; }
  return (
    <M
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </M>
  );
}

/** Pops children in one after another (logos, cards). */
export function Stagger({ children, className, step = 0.06, start = 0, inView = false }: {
  children: ReactNode[]; className?: string; step?: number; start?: number; inView?: boolean;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  const trigger = inView ? { whileInView: "show", viewport: { once: true, margin: "0px 0px -40px 0px" } } : { animate: "show" };
  return (
    <motion.div className={className} initial="hide" {...trigger}
      variants={{ show: { transition: { staggerChildren: step, delayChildren: start } } }}>
      {children.map((c, i) => (
        <motion.div key={i} className="contents-safe"
          variants={{ hide: { opacity: 0, y: 14, scale: 0.92 }, show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 260, damping: 22 } } }}>
          {c}
        </motion.div>
      ))}
    </motion.div>
  );
}
