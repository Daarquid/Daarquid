"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME } from "@/config/app";
import { SignInButton } from "./SignInButton";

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
    <header className="border-b border-ink sticky top-0 bg-white/95 backdrop-blur z-20">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <Link href="/" className="font-serif text-[22px] leading-none truncate">
          {APP_NAME}
        </Link>
        <SignInButton />
      </div>
      <nav className="max-w-2xl mx-auto px-4 sm:px-6 flex gap-5 overflow-x-auto text-[14px] h-10 items-center">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={`shrink-0 py-2 ${path?.startsWith(n.href) ? "text-ink border-b border-ink" : "text-muted"}`}
          >
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
