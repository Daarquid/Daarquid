"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME } from "@/config/app";
import { SignInButton } from "./SignInButton";
import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  { href: "/pick", label: "Pick" },
  { href: "/squad", label: "My squad" },
  { href: "/leaderboard", label: "Table" },
  { href: "/winners", label: "Winners" },
  { href: "/buy", label: "Buy" },
];

export function Header() {
  const path = usePathname();
  return (
    <header className="border-b-[1.5px] border-ink sticky top-0 bg-paper/95 backdrop-blur z-20">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <Link href="/" className="font-serif text-[22px] leading-none truncate">
          {APP_NAME}
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <SignInButton />
        </div>
      </div>
      <nav className="max-w-2xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto text-[14px] h-11 items-center">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={`shrink-0 h-8 px-3 pill inline-flex items-center ${path?.startsWith(n.href) ? "bg-ink text-paper" : "text-muted"}`}
          >
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
