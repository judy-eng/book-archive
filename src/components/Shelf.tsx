"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { bookStatus, recentFirst, STATUS_LABEL, STATUS_ORDER } from "@/lib/books";
import { useArchive } from "@/lib/store";
import BookCover from "./BookCover";
import BookForm from "./BookForm";

/** 책장: 읽기 전 / 읽는 중 / 완독으로 나눠서 표지와 제목을 보여준다. 책을 누르면 그 책의 필사 페이지로 간다. */
export default function Shelf() {
  const archive = useArchive();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  if (!archive) return <p className="opacity-60">불러오는 중…</p>;

  const books = recentFirst(archive.books);
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setAdding((v) => !v)} className="rounded-lg bg-foreground px-4 py-2 text-sm text-background">
          {adding ? "닫기" : "+ 책 추가"}
        </button>
        <Link href="/quotes/new" className="rounded-lg border border-black/20 px-4 py-2 text-sm dark:border-white/25">
          문장 기록하기
        </Link>
      </div>
      {adding && <BookForm onDone={(id) => (id ? router.push(`/shelf/${id}`) : setAdding(false))} />}

      {archive.books.length === 0 && !adding && (
        <p className="opacity-60">아직 책이 없어요. 책을 추가하거나, 설정에서 샘플 데이터를 불러와보세요.</p>
      )}

      {STATUS_ORDER.map((status) => {
        const list = books.filter((b) => bookStatus(b, archive.quotes) === status);
        return (
          <section key={status} aria-label={STATUS_LABEL[status]}>
            <h2 className="mb-3 font-medium">
              {STATUS_LABEL[status]} <span className="text-sm font-normal opacity-60">{list.length}</span>
            </h2>
            {list.length === 0 ? (
              <p className="text-sm opacity-50">이 칸에 있는 책이 없어요.</p>
            ) : (
              <ul className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5">
                {list.map((b) => (
                  <li key={b.id}>
                    <Link href={`/shelf/${b.id}`} className="group flex flex-col gap-1.5">
                      <BookCover title={b.title} coverUrl={b.coverUrl} className="w-full transition-transform group-hover:-translate-y-0.5" />
                      <span className="line-clamp-2 text-sm font-medium group-hover:underline">{b.title}</span>
                      {(b.author || b.genre) && (
                        <span className="truncate text-xs opacity-60">{[b.author, b.genre].filter(Boolean).join(" · ")}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
