"use client";

import { useSearchParams } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { DEFAULT_QUOTES } from "@/lib/defaultQuotes";
import { useArchive } from "@/lib/store";
import QuoteForm, { NEW_BOOK, type Prefill } from "./QuoteForm";

// /quotes/new?default=<기본 문장 id> 로 들어오면 그 문장과 출처를 미리 채워준다.
export default function NewQuoteForm() {
  const archive = useArchive();
  const id = useSearchParams().get("default");
  // cacheComponents에서는 페이지를 떠나도 입력값이 보존된다.
  // 새 기록은 들어올 때마다 빈 폼이어야 하므로, 화면이 가려질 때 key를 바꿔 폼을 새로 만든다.
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);

  if (!archive) return <p className="opacity-60">불러오는 중…</p>;

  const found = id ? DEFAULT_QUOTES.find((q) => q.id === id) : undefined;
  let prefill: Prefill | undefined;
  if (found) {
    const same = archive.books.find((b) => b.title.trim().toLowerCase() === found.work.toLowerCase());
    prefill = {
      text: found.text,
      bookId: same?.id ?? NEW_BOOK,
      newTitle: found.work,
      newAuthor: found.author,
      memo: `원문: ${found.sourceUrl}`,
    };
  }
  return <QuoteForm key={`${visit}:${id ?? ""}`} prefill={prefill} />;
}
