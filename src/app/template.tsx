"use client";
import { motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { pageIndex } from "@/config/nav";

// The page you came from, so each new page slides in from the side you're heading to.
const last = { index: -1 };

export default function Template({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const reduce = useReducedMotion();
  const idx = pageIndex(path);
  const [dir] = useState(() => (last.index < 0 || idx < 0 || idx === last.index ? 0 : idx > last.index ? 1 : -1));
  useEffect(() => {
    last.index = idx;
  }, [idx]);
  if (reduce || dir === 0) return <>{children}</>;
  return (
    <motion.div initial={{ x: dir * 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 30 }}>
      {children}
    </motion.div>
  );
}
