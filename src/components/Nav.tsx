"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/browse", label: "모아보기" },
  { href: "/search", label: "검색" },
  { href: "/settings", label: "설정" },
];

/** 현재 주소(pathname)를 받아 메뉴를 그린다. 주소를 아직 모를 때는 null (강조 없음) */
export function NavView({ pathname }: { pathname: string | null }) {
  const isActive = (href: string) =>
    pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));
  const recordActive = pathname === "/quotes/new";

  return (
    <header className="border-b border-black/10 dark:border-white/15">
      <nav className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-2 gap-y-2 px-4 py-3">
        <Link href="/" className="mr-auto font-semibold">
          필사 아카이브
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
          href="/quotes/new"
          aria-current={recordActive ? "page" : undefined}
          className={`rounded-full border border-foreground px-4 py-1 text-sm transition-colors ${
            recordActive
              ? "bg-foreground font-medium text-background"
              : "text-foreground hover:bg-black/5 dark:hover:bg-white/10"
          }`}
        >
          문장 기록
        </Link>
      </nav>
    </header>
  );
}

export default function Nav() {
  return <NavView pathname={usePathname()} />;
}
