import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, APP_TAGLINE } from "@/config/app";

type SP = Promise<Record<string, string | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === "string") as [string, string][]);
  qs.set("fmt", "post");
  const title = `#${sp.rank ?? "?"} of ${sp.total ?? "?"} in ${APP_NAME}`;
  return {
    title,
    description: APP_TAGLINE,
    openGraph: { title, description: APP_TAGLINE, images: [`/api/og?${qs}`] },
    twitter: { card: "summary_large_image", title, description: APP_TAGLINE, images: [`/api/og?${qs}`] },
  };
}

export default async function Share({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  return (
    <div className="pt-10">
      <p className="text-[13px] text-muted">{sp.w} is ranked</p>
      <h1 className="font-serif text-[96px] leading-none">#{sp.rank}</h1>
      <p className="text-[16px]">of {sp.total} managers · {sp.points} pts</p>
      <p className="mt-6 text-[16px]">{APP_TAGLINE}.</p>
      <Link href="/pick" className="mt-6 inline-flex h-12 px-6 bg-ink text-paper items-center">Pick your squad — free</Link>
    </div>
  );
}
