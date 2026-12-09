"use client";
// Number Ticker (21st.dev · @dev.yadhakim): odometer-style rolling digits.
// Restyled: inherits the surrounding font weight/colour, shows plain text when the phone asks
// for reduced motion, and re-rolls when a live value changes.

import { motion, useInView, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";

interface NumberTickerProps {
  value: number;
  className?: string;
  delay?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  duration?: number;
  direction?: "up" | "down";
}

function Digit({ digit, delay, direction }: { digit: number; delay: number; direction: "up" | "down" }) {
  const from = direction === "up" ? 10 : -10;
  const spring = useSpring(from, { stiffness: 60, damping: 20, mass: 0.8 });
  const y = useTransform(spring, (v) => {
    const current = ((v % 10) + 10) % 10;
    return `${-current * 10}%`;
  });
  useEffect(() => {
    const timer = setTimeout(() => spring.set(digit), delay * 1000);
    return () => clearTimeout(timer);
  }, [digit, delay, spring]);

  return (
    <span className="relative inline-block overflow-hidden align-baseline" style={{ height: "1.15em", width: "0.62em" }}>
      <span className="invisible">0</span>
      <motion.span className="absolute inset-x-0 top-0 flex flex-col items-center" style={{ y }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <span key={n} className="flex items-center justify-center" style={{ height: "1.15em" }}>
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function format(value: number, decimals: number) {
  const fixed = Math.abs(value).toFixed(decimals);
  const [whole, dec] = fixed.split(".");
  const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${value < 0 ? "−" : ""}${dec ? `${withCommas}.${dec}` : withCommas}`;
}

export function NumberTicker({
  value,
  className,
  delay = 0,
  prefix,
  suffix,
  decimals = 0,
  duration = 1.2,
  direction = "up",
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });
  const reduce = useReducedMotion();
  const formatted = useMemo(() => format(value, decimals), [value, decimals]);
  const label = `${prefix ?? ""}${formatted}${suffix ?? ""}`;

  if (reduce) {
    return <span className={cn("tabular-nums", className)}>{label}</span>;
  }

  const chars = formatted.split("");
  let digitIndex = 0;
  const digitCount = chars.filter((c) => /\d/.test(c)).length || 1;

  return (
    <span ref={ref} className={cn("inline-flex items-baseline tabular-nums", className)} aria-label={label}>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {prefix && <span>{prefix}</span>}
        {chars.map((char, i) => {
          if (/\d/.test(char)) {
            const stagger = delay + (digitIndex / digitCount) * duration * 0.6;
            digitIndex++;
            return isInView ? (
              <Digit key={i} digit={parseInt(char)} delay={stagger} direction={direction} />
            ) : (
              <span key={i} className="inline-block" style={{ width: "0.62em" }}>
                0
              </span>
            );
          }
          return <span key={i}>{char}</span>;
        })}
        {suffix && <span>{suffix}</span>}
      </span>
    </span>
  );
}

export { NumberTicker as Component };
