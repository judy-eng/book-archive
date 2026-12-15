"use client";

import Link from "next/link";
import { useEffect } from "react";
import { DEFAULT_QUOTES } from "@/lib/defaultQuotes";
import { useArchive } from "@/lib/store";
import type { ArchiveData, Quote } from "@/lib/types";
import { pickToday, resolveKey } from "@/lib/today";
import { useTodayState, writeTodayState } from "@/lib/todayStore";

const badge = "self-start rounded-full px-2.5 py-0.5 text-xs";

export default function TodayQuote() {
  const archive = useArchive();
  const state = useTodayState();

  // 오늘 아직 안 뽑았으면 한 번 뽑아서 저장한다 (한국 날짜 기준 하루 고정)
  useEffect(() => {
    if (!archive || !state) return;
    const r = pickToday({ quotes: archive.quotes, defaults: DEFAULT_QUOTES, state, now: Date.now() });
    if (r.state !== state) writeTodayState(r.state);
  }, [archive, state]);

  if (!archive || !state) return <p className="mb-8 opacity-60">불러오는 중…</p>;

  const { today } = state;
  const picked = today ? resolveKey(today.key, archive.quotes, DEFAULT_QUOTES) : null;

  return (
    <section className="mb-8 flex flex-col gap-3" aria-label="오늘의 한 문장">
      <h2 className="font-medium">오늘의 한 문장</h2>
      {!picked ? (
        <p className="opacity-60">
          {archive.quotes.length === 0 && DEFAULT_QUOTES.length === 0
            ? "아직 보여줄 문장이 없어요. 첫 문장을 기록해보세요."
            : "오늘의 문장을 고르는 중…"}
        </p>
      ) : picked.source === "mine" ? (
        <MineCard quote={picked.quote} archive={archive} />
      ) : (
        <NewCard quote={picked.quote} />
      )}
    </section>
  );
}

function MineCard({ quote, archive }: { quote: Quote; archive: ArchiveData }) {
  const book = archive.books.find((b) => b.id === quote.bookId);
  return (
    <Link href={`/quotes/${quote.id}`} className="flex flex-col gap-2 rounded-xl border border-black/10 p-4 dark:border-white/15">
      <span className={`${badge} bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100`}>
        내가 필사한 문장
      </span>
      <p className="whitespace-pre-wrap text-lg">{quote.text}</p>
      <p className="text-sm opacity-60">
        {book?.title ?? "알 수 없는 책"}
        {quote.page ? ` · ${quote.page}쪽` : ""}
      </p>
    </Link>
  );
}

function NewCard({ quote }: { quote: (typeof DEFAULT_QUOTES)[number] }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-black/10 p-4 dark:border-white/15">
      <span className={`${badge} bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-100`}>
        새로 만나는 문장
      </span>
      <p className="whitespace-pre-wrap text-lg">{quote.text}</p>
      <p className="text-sm opacity-60">
        {quote.author} · {quote.work}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/quotes/new?default=${encodeURIComponent(quote.id)}`}
          className="rounded-lg bg-foreground px-4 py-2 text-sm text-background"
        >
          필사하기
        </Link>
        <a
          href={quote.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-sky-700 underline underline-offset-4 dark:text-sky-400"
        >
          원문 보기
        </a>
      </div>
    </div>
  );
}
