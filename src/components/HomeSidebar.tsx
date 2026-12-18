"use client";

import Link from "next/link";
import { recentFirst } from "@/lib/books";
import { useArchive } from "@/lib/store";

const row = "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-black/5 dark:hover:bg-white/10";

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#6ea4ec" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
const TAG = "M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8ZM7.5 7.5h.01";
const BOOK = "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2ZM4 19V5";

export default function HomeSidebar() {
  const archive = useArchive();
  const count = (id: string, key: "categoryIds" | "bookId") =>
    archive?.quotes.filter((q) => (key === "bookId" ? q.bookId === id : q.categoryIds.includes(id))).length ?? 0;

  return (
    <aside className="hidden px-3 pb-6 sm:block" style={{ background: "var(--sidebar)" }} aria-label="바로가기">
      <p className="px-2 pb-1 pt-3 text-sm font-bold">카테고리</p>
      <ul>
        {(archive?.categories ?? []).map((c) => (
          <li key={c.id}>
            <Link href={`/browse?category=${encodeURIComponent(c.id)}`} className={row}>
              <Icon d={TAG} />
              <span className="min-w-0 flex-1 truncate opacity-80">{c.name}</span>
              <span className="text-xs opacity-50">{count(c.id, "categoryIds")}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="px-2 pb-1 pt-5 text-sm font-bold">최근 책</p>
      <ul>
        {recentFirst(archive?.books ?? []).slice(0, 5).map((b) => (
          <li key={b.id}>
            <Link href={`/browse?book=${encodeURIComponent(b.id)}`} className={row}>
              <Icon d={BOOK} />
              <span className="min-w-0 flex-1 truncate opacity-80">{b.title}</span>
            </Link>
          </li>
        ))}
        {archive && archive.books.length === 0 && <li className="px-2 text-xs opacity-50">아직 책이 없어요</li>}
      </ul>
    </aside>
  );
}
