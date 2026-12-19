"use client";

import Link from "next/link";
import { useEffect } from "react";
import { DEFAULT_QUOTES } from "@/lib/defaultQuotes";
import { useArchive } from "@/lib/store";
import { pickToday, resolveKey } from "@/lib/today";
import { useTodayState, writeTodayState } from "@/lib/todayStore";
import CalendarCard from "./CalendarCard";

const badge = "inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-medium";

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
    <section className="flex max-w-sm flex-col gap-3" aria-label="오늘의 한 문장">
      <h1 className="font-medium">오늘의 한 문장</h1>
      {!today || !picked ? (
        <p className="opacity-60">
          {archive.quotes.length === 0 && DEFAULT_QUOTES.length === 0
            ? "아직 보여줄 문장이 없어요. 첫 문장을 기록해보세요."
            : "오늘의 문장을 고르는 중…"}
        </p>
      ) : picked.source === "mine" ? (
        <>
          <span className={`${badge} bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100`}>
            <span aria-hidden="true">●</span> 내가 필사한 문장
          </span>
          <CalendarCard
            date={today.date}
            text={picked.quote.text}
            source={archive.books.find((b) => b.id === picked.quote.bookId)?.title ?? "알 수 없는 책"}
            author={archive.books.find((b) => b.id === picked.quote.bookId)?.author}
          />
          <Link
            href={`/quotes/${picked.quote.id}`}
            className="self-start text-sm text-sky-700 underline underline-offset-4 dark:text-sky-400"
          >
            원래 기록 보기 →
          </Link>
        </>
      ) : (
        <>
          <span className={`${badge} bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-100`}>
            <span aria-hidden="true">●</span> 새로 만나는 문장
          </span>
          <CalendarCard date={today.date} text={picked.quote.text} source={picked.quote.work} author={picked.quote.author} />
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/quotes/new?default=${encodeURIComponent(picked.quote.id)}`}
              className="rounded-lg bg-foreground px-4 py-2 text-sm text-background"
            >
              필사하기
            </Link>
            <a
              href={picked.quote.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-sky-700 underline underline-offset-4 dark:text-sky-400"
            >
              원문 보기
            </a>
          </div>
        </>
      )}
    </section>
  );
}
