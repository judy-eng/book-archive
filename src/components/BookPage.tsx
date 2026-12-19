"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { bookDates, bookStatus, STATUS_LABEL, STATUS_ORDER } from "@/lib/books";
import { deleteBook, setBookStatus, useArchive } from "@/lib/store";
import BookCover from "./BookCover";
import BookForm from "./BookForm";
import QuoteCard from "./QuoteCard";
import QuoteForm from "./QuoteForm";

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("ko-KR") : "-");

/** 한 권의 책 페이지: 표지와 정보, 읽기 상태, 필사 날짜, 이 책에 문장 기록하기, 이 책의 문장들 */
export default function BookPage() {
  const { id } = useParams<{ id: string }>();
  const archive = useArchive();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [formKey, setFormKey] = useState(0); // 저장하면 입력칸을 비우려고 바꾼다
  const [writing, setWriting] = useState(false);
  if (!archive) return <p className="opacity-60">불러오는 중…</p>;

  const book = archive.books.find((b) => b.id === id);
  if (!book) {
    return (
      <p>
        책을 찾을 수 없어요. <Link href="/shelf" className="underline">책장으로</Link>
      </p>
    );
  }
  const quotes = archive.quotes.filter((q) => q.bookId === book.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const status = bookStatus(book, archive.quotes);
  const dates = bookDates(book, archive.quotes);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/shelf" className="self-start text-sm underline underline-offset-4 opacity-70">← 책장</Link>

      <div className="flex gap-4">
        <BookCover title={book.title} coverUrl={book.coverUrl} className="w-28 shrink-0 sm:w-36" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="text-xl font-semibold">{book.title}</h1>
          <p className="text-sm opacity-70">{[book.author, book.genre].filter(Boolean).join(" · ") || "저자, 장르 정보 없음"}</p>
          <div role="group" aria-label="읽기 상태" className="flex flex-wrap gap-2">
            {STATUS_ORDER.map((s) => (
              <button
                key={s}
                onClick={() => setBookStatus(book.id, s)}
                aria-pressed={status === s}
                className={` border px-3 py-1 text-sm ${
                  status === s ? "border-foreground bg-foreground text-background" : "border-black/20 dark:border-white/25"
                }`}
              >
                {STATUS_LABEL[s]}
              </button>
            ))}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
            <dt className="opacity-60">첫 필사일</dt><dd>{fmt(dates.first)}</dd>
            <dt className="opacity-60">마지막 필사일</dt><dd>{fmt(dates.last)}</dd>
            <dt className="opacity-60">완독일</dt><dd>{fmt(dates.finished)}</dd>
          </dl>
          <div className="flex gap-4 text-sm underline underline-offset-4">
            <button onClick={() => setEditing((v) => !v)} className="opacity-70">
              {editing ? "정보 수정 닫기" : "책 정보 수정"}
            </button>
            <button
              className="text-red-600"
              onClick={() => {
                const note = quotes.length > 0 ? ` 이 책의 문장 ${quotes.length}개도 함께 삭제돼요.` : "";
                if (!window.confirm(`"${book.title}" 책을 삭제할까요?${note} 되돌릴 수 없어요.`)) return;
                router.replace("/shelf");
                deleteBook(book.id);
              }}
            >
              책 삭제
            </button>
          </div>
        </div>
      </div>

      {editing && <BookForm editing={book} onDone={() => setEditing(false)} />}

      <section className="flex flex-col gap-3">
        <button onClick={() => setWriting((v) => !v)} className="self-start bg-foreground px-4 py-2 text-sm text-background">
          {writing ? "닫기" : "이 책에 문장 기록하기"}
        </button>
        {writing && <QuoteForm key={formKey} lockBookId={book.id} afterSave={() => { setFormKey((k) => k + 1); setWriting(false); }} />}
      </section>

      <section>
        <h2 className="mb-3 font-medium">이 책의 문장 <span className="text-sm font-normal opacity-60">{quotes.length}</span></h2>
        {quotes.length === 0 ? (
          <p className="opacity-60">아직 기록한 문장이 없어요. 첫 문장을 기록하면 읽는 중으로 바뀌어요.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {quotes.map((q) => (
              <QuoteCard key={q.id} quote={q} archive={archive} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
