"use client";

import { useState } from "react";
import { useArchive } from "@/lib/store";
import QuoteCard from "./QuoteCard";

export default function Search() {
  const archive = useArchive();
  const [query, setQuery] = useState("");
  if (!archive) return <p className="opacity-60">불러오는 중…</p>;

  // 공백으로 나눈 단어가 모두 (문장 본문 + 메모 + 책 제목) 안에 들어 있어야 한다
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results =
    terms.length === 0
      ? []
      : archive.quotes.filter((q) => {
          const title = archive.books.find((b) => b.id === q.bookId)?.title ?? "";
          const haystack = `${q.text} ${q.memo ?? ""} ${title}`.toLowerCase();
          return terms.every((t) => haystack.includes(t));
        });

  return (
    <div className="flex flex-col gap-4">
      <input
        type="search"
        className="w-full rounded-lg border border-black/20 bg-transparent px-3 py-2 dark:border-white/25"
        placeholder="문장, 메모, 책 제목에서 찾기"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="검색어"
      />
      {terms.length === 0 ? (
        <p className="opacity-60">검색어를 입력하세요.</p>
      ) : results.length === 0 ? (
        <p className="opacity-60">검색 결과가 없어요.</p>
      ) : (
        <>
          <p className="text-sm opacity-60">{results.length}개</p>
          <ul className="flex flex-col gap-3">
            {results.map((q) => (
              <QuoteCard key={q.id} quote={q} archive={archive} highlight={terms} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
