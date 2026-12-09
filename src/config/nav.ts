/** Page order for the nav and for swiping between pages. */
export const PAGES = [
  { href: "/", label: "Home" },
  { href: "/pick", label: "Pick" },
  { href: "/squad", label: "My squad" },
  { href: "/leaderboard", label: "Table" },
  { href: "/winners", label: "Winners" },
  { href: "/buy", label: "Buy" },
] as const;

export const pageIndex = (path: string | null) => {
  if (!path || path === "/") return 0;
  const i = PAGES.findIndex((p) => p.href !== "/" && path.startsWith(p.href));
  return i < 0 ? -1 : i;
};
