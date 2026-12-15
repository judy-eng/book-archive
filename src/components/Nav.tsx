import Link from "next/link";

const links = [
  { href: "/browse", label: "모아보기" },
  { href: "/search", label: "검색" },
  { href: "/settings", label: "설정" },
];

export default function Nav() {
  return (
    <header className="border-b border-black/10 dark:border-white/15">
      <nav className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/" className="mr-auto font-semibold">
          필사 아카이브
        </Link>
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="text-sm">
            {l.label}
          </Link>
        ))}
        <Link
          href="/quotes/new"
          className="rounded-full bg-foreground px-4 py-1.5 text-sm text-background"
        >
          문장 기록
        </Link>
      </nav>
    </header>
  );
}
