"use client";

import { useSearchParams } from "next/navigation";
import { DEFAULT_QUOTES } from "@/lib/defaultQuotes";
import { useArchive } from "@/lib/store";
import QuoteForm, { NEW_BOOK, type Prefill } from "./QuoteForm";

// /quotes/new?default=<기본 문장 id> 로 들어오면 그 문장과 출처를 미리 채워준다.
export default function NewQuoteForm() {
  const archive = useArchive();
  const id = useSearchParams().get("default");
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
  return <QuoteForm prefill={prefill} />;
}
