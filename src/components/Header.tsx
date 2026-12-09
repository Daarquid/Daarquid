"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME } from "@/config/app";
import { PAGES, pageIndex } from "@/config/nav";
import { SignInButton } from "./SignInButton";

const NAV = PAGES.filter((p) => p.href !== "/");

export function Header() {
  const path = usePathname();
  const idx = pageIndex(path);
  const links = (
    <>
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          className={`shrink-0 h-8 px-3 pill inline-flex items-center ${path?.startsWith(n.href) ? "bg-ink text-paper" : "text-muted hover:text-ink"}`}
        >
          {n.label}
        </Link>
      ))}
    </>
  );
  return (
    <header className="border-b border-rule sticky top-0 bg-paper/95 backdrop-blur z-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-14 lg:h-16 flex items-center justify-between gap-4">
        <Link href="/" className="font-serif text-[24px] lg:text-[28px] leading-none truncate">
          {APP_NAME}
        </Link>
        <nav className="hidden lg:flex items-center gap-1 text-[14px]">{links}</nav>
        <SignInButton />
      </div>
      <nav className="lg:hidden max-w-7xl mx-auto px-4 sm:px-8 flex gap-1 overflow-x-auto text-[14px] h-11 items-center">{links}</nav>
      {idx >= 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-1 flex gap-1 pb-0" aria-hidden="true">
          {PAGES.map((p, i) => (
            <span key={p.href} className={`h-[3px] flex-1 rounded-full transition-colors ${i === idx ? "bg-ink" : "bg-transparent"}`} />
          ))}
        </div>
      )}
    </header>
  );
}
