"use client";
// Confetti (21st.dev · @dillionverma / Magic UI), with a "Members' matchday" palette helper.
import type { ReactNode } from "react";
import React, { createContext, forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import type { GlobalOptions as ConfettiGlobalOptions, CreateTypes as ConfettiInstance, Options as ConfettiOptions } from "canvas-confetti";
import confetti from "canvas-confetti";

import { Button, type ButtonProps } from "@/components/ui/button";

/** Cream, ink, live green, captain purple. */
export const MATCHDAY_COLORS = ["#f4efe6", "#1a1a1a", "#00e676", "#2a0631", "#fbf8f2"];

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** One celebratory burst (skipped if the phone asks for reduced motion). Used when a squad is locked in. */
export function celebrate() {
  if (reducedMotion()) return;
  const base = { colors: MATCHDAY_COLORS, disableForReducedMotion: true, zIndex: 60, ticks: 180 };
  confetti({ ...base, particleCount: 70, spread: 75, startVelocity: 45, origin: { x: 0.5, y: 0.85 } });
  setTimeout(() => {
    confetti({ ...base, particleCount: 35, angle: 60, spread: 55, origin: { x: 0, y: 0.8 } });
    confetti({ ...base, particleCount: 35, angle: 120, spread: 55, origin: { x: 1, y: 0.8 } });
  }, 180);
}

type Api = { fire: (options?: ConfettiOptions) => void };

type Props = React.ComponentPropsWithRef<"canvas"> & {
  options?: ConfettiOptions;
  globalOptions?: ConfettiGlobalOptions;
  manualstart?: boolean;
  children?: ReactNode;
};

export type ConfettiRef = Api | null;

const ConfettiContext = createContext<Api>({} as Api);

const Confetti = forwardRef<ConfettiRef, Props>((props, ref) => {
  const { options, globalOptions = { resize: true, useWorker: true }, manualstart = false, children, ...rest } = props;
  const instanceRef = useRef<ConfettiInstance | null>(null);

  const canvasRef = useCallback(
    (node: HTMLCanvasElement) => {
      if (node !== null) {
        if (instanceRef.current) return;
        instanceRef.current = confetti.create(node, { ...globalOptions, resize: true });
      } else if (instanceRef.current) {
        instanceRef.current.reset();
        instanceRef.current = null;
      }
    },
    [globalOptions],
  );

  const fire = useCallback((opts = {}) => instanceRef.current?.({ ...options, ...opts }), [options]);
  const api = useMemo(() => ({ fire }), [fire]);
  useImperativeHandle(ref, () => api, [api]);

  useEffect(() => {
    if (!manualstart) fire();
  }, [manualstart, fire]);

  return (
    <ConfettiContext.Provider value={api}>
      <canvas ref={canvasRef} {...rest} />
      {children}
    </ConfettiContext.Provider>
  );
});

interface ConfettiButtonProps extends ButtonProps {
  options?: ConfettiOptions & ConfettiGlobalOptions & { canvas?: HTMLCanvasElement };
  children?: React.ReactNode;
}

function ConfettiButton({ options, children, ...props }: ConfettiButtonProps) {
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    confetti({ colors: MATCHDAY_COLORS, ...options, origin: { x: x / window.innerWidth, y: y / window.innerHeight } });
  };
  return (
    <Button onClick={handleClick} {...props}>
      {children}
    </Button>
  );
}

Confetti.displayName = "Confetti";

export { Confetti, ConfettiButton };
