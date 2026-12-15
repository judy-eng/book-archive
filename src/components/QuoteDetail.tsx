"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  PRACTICE_CATEGORY_ID,
  deleteQuote,
  markViewed,
  setPracticed,
  useArchive,
} from "@/lib/store";
import QuoteForm from "./QuoteForm";

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("ko-KR") : "-");

export default function QuoteDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const archive = useArchive();
  const [editing, setEditing] = useState(false);
  const viewedFor = useRef<string | null>(null);

  const exists = archive?.quotes.some((q) => q.id === id) ?? false;
  useEffect(() => {
    // 같은 문장은 한 번만 센다 (개발 모드의 effect 중복 실행 방지)
    if (exists && viewedFor.current !== id) {
      viewedFor.current = id;
      markViewed(id);
    }
  }, [exists, id]);

  if (!archive) return <p className="opacity-60">불러오는 중…</p>;
  const quote = archive.quotes.find((q) => q.id === id);
  if (!quote) {
    return (
      <p>
        문장을 찾을 수 없어요.{" "}
        <Link href="/" className="underline">
          홈으로
        </Link>
      </p>
    );
  }

  if (editing) {
    return (
      <>
        <h1 className="mb-5 text-xl font-semibold">문장 수정</h1>
        <QuoteForm editing={quote} onDone={() => setEditing(false)} />
        <button onClick={() => setEditing(false)} className="mt-3 text-sm underline">
          수정 취소
        </button>
      </>
    );
  }

  const book = archive.books.find((b) => b.id === quote.bookId);
  const names = quote.categoryIds
    .map((cid) => archive.categories.find((c) => c.id === cid)?.name)
    .filter((n): n is string => Boolean(n));
  const isPractice = quote.categoryIds.includes(PRACTICE_CATEGORY_ID);

  function handleDelete() {
    if (!window.confirm("이 문장을 삭제할까요? 되돌릴 수 없어요.")) return;
    deleteQuote(quote!.id);
    router.push("/");
  }

  return (
    <article className="flex flex-col gap-4">
      <blockquote className="whitespace-pre-wrap text-xl leading-relaxed">{quote.text}</blockquote>
      <p className="opacity-70">
        {book?.title ?? "알 수 없는 책"}
        {book?.author ? ` — ${book.author}` : ""}
        {quote.page ? ` · ${quote.page}쪽` : ""}
      </p>
      {quote.memo && (
        <p className="whitespace-pre-wrap rounded-lg bg-black/5 p-3 dark:bg-white/10">
          {quote.memo}
        </p>
      )}
      <p className="flex flex-wrap gap-1.5 text-sm">
        {names.length === 0 && <span className="opacity-50">분류 없음</span>}
        {names.map((n) => (
          <span key={n} className="rounded-full bg-black/5 px-2.5 py-0.5 dark:bg-white/10">
            {n}
          </span>
        ))}
      </p>
      <p className="text-sm opacity-60">
        기록 {fmt(quote.createdAt)} · 조회 {quote.viewCount}회
        {quote.practicedAt ? ` · 실천 ${fmt(quote.practicedAt)}` : ""}
      </p>

      <div className="flex flex-wrap gap-2">
        {isPractice &&
          (quote.practicedAt ? (
            <button
              onClick={() => setPracticed(quote.id, false)}
              className="rounded-lg border border-black/20 px-4 py-2 dark:border-white/25"
            >
              실천 표시 취소
            </button>
          ) : (
            <button
              onClick={() => setPracticed(quote.id, true)}
              className="rounded-lg bg-foreground px-4 py-2 text-background"
            >
              실천했어요
            </button>
          ))}
        <button
          onClick={() => setEditing(true)}
          className="rounded-lg border border-black/20 px-4 py-2 dark:border-white/25"
        >
          수정
        </button>
        <button
          onClick={handleDelete}
          className="rounded-lg border border-red-600/50 px-4 py-2 text-red-600"
        >
          삭제
        </button>
      </div>
    </article>
  );
}
