"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { PAGES, pageIndex } from "@/config/nav";

/**
 * Swipe between pages in nav order.
 * - Mac trackpad: two-finger horizontal swipe (horizontal wheel events).
 * - Phone: one-finger horizontal swipe.
 * Ignored inside anything that scrolls sideways itself, inside inputs, and while a dialog is open.
 */
export function SwipeNav() {
  const router = useRouter();
  const path = usePathname();
  const idx = pageIndex(path);
  const state = useRef({ acc: 0, lock: 0, timer: 0 as unknown as ReturnType<typeof setTimeout> });

  useEffect(() => {
    if (idx < 0) return;
    const go = (step: 1 | -1) => {
      const next = idx + step;
      if (next < 0 || next >= PAGES.length) return;
      state.current.lock = Date.now() + 900; // one page per gesture
      router.push(PAGES[next].href);
    };
    const blocked = (target: EventTarget | null, dx: number) => {
      let el = target as HTMLElement | null;
      while (el && el !== document.body) {
        if (el.matches?.("input, textarea, select, [role=dialog], [data-no-swipe]")) return true;
        const s = getComputedStyle(el);
        if ((s.overflowX === "auto" || s.overflowX === "scroll") && el.scrollWidth > el.clientWidth + 2) {
          // let the element scroll unless it's already at the edge in that direction
          if (dx > 0 && el.scrollLeft + el.clientWidth < el.scrollWidth - 1) return true;
          if (dx < 0 && el.scrollLeft > 0) return true;
        }
        el = el.parentElement;
      }
      return false;
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.5 || e.ctrlKey) return;
      if (Date.now() < state.current.lock || blocked(e.target, e.deltaX)) {
        state.current.acc = 0;
        return;
      }
      state.current.acc += e.deltaX;
      clearTimeout(state.current.timer);
      state.current.timer = setTimeout(() => (state.current.acc = 0), 250);
      if (Math.abs(state.current.acc) > 140) {
        const dir = state.current.acc > 0 ? 1 : -1; // fingers move left → next page
        state.current.acc = 0;
        go(dir);
      }
    };

    let start: { x: number; y: number; t: number; target: EventTarget | null } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return (start = null);
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), target: e.target };
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!start) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      const quick = Date.now() - start.t < 700;
      if (quick && Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy) * 2 && !blocked(start.target, -dx) && Date.now() >= state.current.lock) {
        go(dx < 0 ? 1 : -1);
      }
      start = null;
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [idx, router]);

  return null;
}
