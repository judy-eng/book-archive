"use client";

import Link from "next/link";
import { bookStatus, readingProgress, recentFirst, STATUS_LABEL, STATUS_ORDER } from "@/lib/books";
import { useArchive } from "@/lib/store";
import type { ArchiveData, Book, ReadingStatus } from "@/lib/types";
import BookCover from "./BookCover";
import { PageIcon, SectionHeader, Toggle } from "./notion";

const DOT: Record<ReadingStatus, string> = { before: "#d6d6d3", reading: "#f5c518", done: "#4caf6d" };

/** 홈 왼쪽: 읽기 상태별 책장. 카드를 누르면 그 책의 필사 페이지로 간다. */
export default function HomeShelf() {
  const archive = useArchive();
  if (!archive) return <p className="opacity-60">불러오는 중…</p>;
  const books = recentFirst(archive.books);

  return (
    <section aria-label="책장" className="min-w-0">
      <SectionHeader caption="독서 상태별로 보기" title="책장" emoji="📚" href="/shelf" />
      <div className="flex flex-col divide-y divide-black/10 dark:divide-white/15">
        {STATUS_ORDER.map((status) => {
          const list = books.filter((b) => bookStatus(b, archive.quotes) === status);
          return (
            <Toggle
              key={status}
              label={
                <>
                  <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ background: DOT[status] }} />
                  {STATUS_LABEL[status]}
                  <span className="opacity-40">{list.length}</span>
                </>
              }
            >
              {list.length === 0 ? (
                <p className="text-sm opacity-50">이 칸에 있는 책이 없어요.</p>
              ) : (
                <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {list.map((b) => (
                    <BookTile key={b.id} book={b} archive={archive} />
                  ))}
                </ul>
              )}
            </Toggle>
          );
        })}
      </div>
    </section>
  );
}

function BookTile({ book, archive }: { book: Book; archive: ArchiveData }) {
  const progress = readingProgress(book, archive.quotes);
  return (
    <li>
      <Link href={`/shelf/${book.id}`} className="flex h-full flex-col overflow-hidden rounded-lg border border-black/10 shadow-sm hover:bg-black/[0.03] dark:border-white/15 dark:hover:bg-white/5">
        <span className="flex justify-center border-b border-black/10 dark:border-white/15">
          <BookCover title={book.title} coverUrl={book.coverUrl} className="w-20 !rounded-none" />
        </span>
        <span className="flex flex-col gap-1.5 p-2.5">
          <span className="flex items-start gap-1.5 text-sm font-medium">
            <PageIcon />
            <span className="line-clamp-2 break-keep">{book.title}</span>
          </span>
          <span className="truncate text-xs opacity-70">{book.author ?? "저자 미상"}</span>
          <span className="flex items-center gap-1.5 text-xs opacity-70">
            {progress === null ? "진행률 -" : `${progress}%`}
            <Ring value={progress ?? 0} />
          </span>
        </span>
      </Link>
    </li>
  );
}

function Ring({ value }: { value: number }) {
  const length = 2 * Math.PI * 6;
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" className="-rotate-90">
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
      {value > 0 && <circle cx="8" cy="8" r="6" fill="none" stroke="#4f8ff0" strokeWidth="2.5" strokeDasharray={`${(value / 100) * length} ${length}`} />}
    </svg>
  );
}
