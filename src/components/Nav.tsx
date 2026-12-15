import Link from "next/link";

export default function Nav() {
  return (
    <header className="border-b border-black/10 dark:border-white/15">
      <nav className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-semibold">
          필사 아카이브
        </Link>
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
