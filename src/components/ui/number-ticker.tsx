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
  /** Roll in from 0 when first shown (default). Off: show the value at once and only roll when it changes (live prices). */
  rollOnMount?: boolean;
}

const H = "1.2em";

function Digit({ digit, delay, direction, roll }: { digit: number; delay: number; direction: "up" | "down"; roll: boolean }) {
  const from = roll ? (direction === "up" ? 10 : -10) : digit;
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
    <span className="relative inline-block overflow-hidden" style={{ height: H, lineHeight: H, width: "0.62em" }}>
      <motion.span className="absolute inset-x-0 top-0 flex flex-col items-center" style={{ y }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <span key={n} className="block text-center" style={{ height: H, lineHeight: H }}>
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
  rollOnMount = true,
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
    <span ref={ref} className={cn("inline-block tabular-nums whitespace-nowrap", className)} style={{ verticalAlign: "-0.27em" }} aria-label={label}>
      <span aria-hidden="true" className="inline-flex" style={{ height: H, lineHeight: H }}>
        {prefix && <span>{prefix}</span>}
        {chars.map((char, i) => {
          if (/\d/.test(char)) {
            const stagger = delay + (digitIndex / digitCount) * duration * 0.6;
            digitIndex++;
            return isInView || !rollOnMount ? (
              <Digit key={i} digit={parseInt(char)} delay={rollOnMount ? stagger : 0} direction={direction} roll={rollOnMount} />
            ) : (
              <span key={i} className="inline-block text-center" style={{ width: "0.62em" }}>
                {char}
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
