"use client";
import { Avatar as Root, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "./cn";

const SIZE = { sm: "h-8 w-8 text-[11px]", md: "h-12 w-12 text-[13px]", lg: "h-16 w-16 text-[16px]" } as const;

/** Avatar for the leaderboard: image if given, else initials. `ring` marks the reader's own entry. */
export function Avatar({ name, src, size = "sm", ring = false }: { name: string; src?: string; size?: keyof typeof SIZE; ring?: boolean }) {
  const initials = name.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "?";
  return (
    <Root className={cn(SIZE[size], "border border-rule bg-surface", ring && "ring-2 ring-ink ring-offset-2 ring-offset-paper")}>
      {src && <AvatarImage src={src} alt="" />}
      <AvatarFallback className="font-semibold">{initials}</AvatarFallback>
    </Root>
  );
}
