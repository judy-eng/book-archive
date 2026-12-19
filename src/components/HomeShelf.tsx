"use client";

import Link from "next/link";
import { booksByRecentQuote } from "@/lib/books";
import { useArchive } from "@/lib/store";
import BookCover from "./BookCover";

/** 홈의 책장: 최근 필사한 책의 표지와 제목. 누르면 그 책의 필사 페이지로 간다. */
export default function HomeShelf() {
  const archive = useArchive();
  if (!archive) return null;
  const books = booksByRecentQuote(archive.books, archive.quotes).slice(0, 8);

  return (
    <section aria-label="책장">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-medium">책장</h2>
        <Link href="/shelf" className="text-sm underline underline-offset-4 opacity-70">전체 보기 →</Link>
      </div>
      {books.length === 0 ? (
        <p className="opacity-60">
          아직 책이 없어요. <Link href="/shelf" className="underline">책장에서 책을 추가</Link>해보세요.
        </p>
      ) : (
        <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-8">
          {books.map((b) => (
            <li key={b.id}>
              <Link href={`/shelf/${b.id}`} className="group flex flex-col gap-1">
                <BookCover title={b.title} coverUrl={b.coverUrl} className="w-full transition-transform group-hover:-translate-y-0.5" />
                <span className="line-clamp-2 text-xs font-medium group-hover:underline">{b.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
