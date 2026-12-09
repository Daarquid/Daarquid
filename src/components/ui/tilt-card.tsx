"use client";
// Tilt Card (21st.dev · karaui). Tilt + glare only with a real mouse; flat on touch devices
// (phones, Phantom's in-app browser) and when the phone asks for reduced motion.

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Cursor-follow physics for decorative mouse tracking (magnetic, tilt, dock). */
const SPRING_MOUSE = { stiffness: 200, damping: 15, mass: 0.3 } as const;

/** True only on devices with a real hover (mouse / trackpad). */
function useHoverCapable() {
  const [canHover, setCanHover] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setCanHover(mq.matches);
    const t = setTimeout(update, 0);
    mq.addEventListener?.("change", update);
    return () => {
      clearTimeout(t);
      mq.removeEventListener?.("change", update);
    };
  }, []);
  return canHover;
}

export interface TiltCardProps {
  children: ReactNode;
  max?: number;
  glare?: boolean;
  className?: string;
}

export function TiltCard({ children, max = 6, glare = true, className }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const canHover = useHoverCapable();
  const enabled = !reduce && canHover;
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const srx = useSpring(rx, SPRING_MOUSE);
  const sry = useSpring(ry, SPRING_MOUSE);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !enabled) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    ry.set((px - 0.5) * max);
    rx.set((0.5 - py) * max);
    gx.set(px * 100);
    gy.set(py * 100);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  const transform = useMotionTemplate`perspective(1000px) rotateX(${srx}deg) rotateY(${sry}deg)`;
  const glareBg = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, var(--foreground), transparent 50%)`;

  return (
    <motion.div
      ref={ref}
      onMouseMove={enabled ? onMove : undefined}
      onMouseLeave={enabled ? onLeave : undefined}
      style={enabled ? { transform, transformStyle: "preserve-3d" } : undefined}
      className={cn("relative overflow-hidden rounded-[var(--radius-card)]", enabled && "will-change-transform", className)}
    >
      {children}
      {glare && enabled ? (
        <motion.div aria-hidden style={{ background: glareBg }} className="pointer-events-none absolute inset-0 opacity-[0.06]" />
      ) : null}
    </motion.div>
  );
}

export default TiltCard;
