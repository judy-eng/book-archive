"use client";

import { useArchive } from "@/lib/store";

export default function RecentQuotes() {
  const archive = useArchive();
  if (!archive) return <p className="opacity-60">불러오는 중…</p>;
  if (archive.quotes.length === 0) {
    return <p className="opacity-60">아직 기록한 문장이 없어요. 첫 문장을 기록해보세요.</p>;
  }

  const books = new Map(archive.books.map((b) => [b.id, b]));
  const categories = new Map(archive.categories.map((c) => [c.id, c.name]));
  const recent = [...archive.quotes]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 10);

  return (
    <ul className="flex flex-col gap-3">
      {recent.map((q) => {
        const book = books.get(q.bookId);
        return (
          <li key={q.id} className="rounded-xl border border-black/10 p-4 dark:border-white/15">
            <p className="whitespace-pre-wrap">{q.text}</p>
            <p className="mt-2 text-sm opacity-60">
              {book?.title ?? "알 수 없는 책"}
              {q.page ? ` · ${q.page}쪽` : ""}
            </p>
            <p className="mt-1 flex flex-wrap gap-1.5 text-xs">
              {q.categoryIds.map((id) => (
                <span key={id} className="rounded-full bg-black/5 px-2 py-0.5 dark:bg-white/10">
                  {categories.get(id) ?? "삭제된 카테고리"}
                </span>
              ))}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
