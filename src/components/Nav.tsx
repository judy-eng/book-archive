"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { loginEnabled } from "@/lib/supabase";

function HomeIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5 10v10h5v-6h4v6h5V10" />
    </svg>
  );
}

const links = [
  { href: "/browse", label: "모아보기" },
  { href: "/search", label: "검색" },
  { href: "/settings", label: "설정" },
  ...(loginEnabled ? [{ href: "/account", label: "계정" }] : []),
];

/** 현재 주소(pathname)를 받아 메뉴를 그린다. 주소를 아직 모를 때는 null (강조 없음) */
export function NavView({ pathname }: { pathname: string | null }) {
  const isActive = (href: string) =>
    pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));
  const recordActive = pathname === "/shelf" || (pathname?.startsWith("/shelf/") ?? false);
  const homeActive = pathname === "/";

  return (
    <header className="border-b border-black/10 dark:border-white/15">
      <nav
        className={`flex flex-wrap items-center gap-x-2 gap-y-2 px-4 py-3 ${
          homeActive ? "sm:px-8" : "mx-auto max-w-3xl"
        }`}
      >
        <Link href="/" className="mr-auto font-semibold">
          필사 아카이브
        </Link>
        <Link
          href="/"
          aria-current={homeActive ? "page" : undefined}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm transition-colors ${
            homeActive
              ? "bg-foreground font-medium text-background"
              : "hover:bg-black/5 dark:hover:bg-white/10"
          }`}
        >
          <HomeIcon />홈
        </Link>
        {links.map((l) => {
          const active = isActive(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3 py-1 text-sm transition-colors ${
                active
                  ? "bg-foreground font-medium text-background"
                  : "hover:bg-black/5 dark:hover:bg-white/10"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
        <Link
          href="/shelf"
          aria-current={recordActive ? "page" : undefined}
          className={`rounded-full border border-foreground px-4 py-1 text-sm transition-colors ${
            recordActive
              ? "bg-foreground font-medium text-background"
              : "text-foreground hover:bg-black/5 dark:hover:bg-white/10"
          }`}
        >
          책장
        </Link>
      </nav>
    </header>
  );
}

export default function Nav() {
  return <NavView pathname={usePathname()} />;
}
