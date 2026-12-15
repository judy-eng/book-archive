"use client";

import Link from "next/link";
import { useState } from "react";
import type { AgentAnswer as Answer, TraceStep } from "@/lib/agent/run";
import type { ArchiveData } from "@/lib/types";

type Result =
  | { kind: "quote"; quoteId: string; reason: string }
  | { kind: "external"; item: Answer["externalItems"][number] };

const card = "block rounded-xl border border-black/10 p-4 dark:border-white/15";

// 문장은 quoteId로 저장된 원문을 불러와서 보여준다 (모델이 쓴 문장은 쓰지 않는다)
// 결과는 1개만 먼저 보여주고, "더 보기"를 누를 때마다 하나씩 더 보여준다.
export default function AgentAnswer({
  answer,
  trace,
  archive,
}: {
  answer: Answer;
  trace: TraceStep[];
  archive: ArchiveData;
}) {
  const [shown, setShown] = useState(1);

  // 저장소에 없는 문장은 아예 결과로 세지 않는다
  const results: Result[] = [
    ...answer.myQuotes
      .filter((m) => archive.quotes.some((q) => q.id === m.quoteId))
      .map((m) => ({ kind: "quote" as const, quoteId: m.quoteId, reason: m.reason })),
    ...answer.externalItems.map((item) => ({ kind: "external" as const, item })),
  ];
  const remaining = results.length - shown;

  return (
    <div className="flex flex-col gap-3">
      <p>{answer.summary}</p>

      {results.slice(0, shown).map((r) => {
        if (r.kind === "external") {
          return (
            <a
              key={r.item.url}
              href={r.item.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${card} analog-link group relative`}
            >
              {/* 마우스를 올리거나 키보드로 가면 나타나는 "이동" 탭 */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 right-4 rounded-t-md bg-sky-500 px-2.5 py-0.5 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                이동
              </span>
              <p className="font-medium decoration-2 underline-offset-4 group-hover:text-sky-600 group-hover:underline group-focus-visible:text-sky-600 group-focus-visible:underline dark:group-hover:text-sky-400 dark:group-focus-visible:text-sky-400">
                {r.item.type === "book" ? "📖" : "▶️"} {r.item.title}
              </p>
              {r.item.reason && <p className="mt-1 text-sm">{r.item.reason}</p>}
            </a>
          );
        }
        const q = archive.quotes.find((x) => x.id === r.quoteId)!;
        const book = archive.books.find((b) => b.id === q.bookId);
        return (
          <Link key={r.quoteId} href={`/quotes/${q.id}`} className={card}>
            <p className="whitespace-pre-wrap">{q.text}</p>
            <p className="mt-2 text-sm opacity-60">
              {book?.title ?? "알 수 없는 책"}
              {q.page ? ` · ${q.page}쪽` : ""}
            </p>
            {r.reason && <p className="mt-2 text-sm">💬 {r.reason}</p>}
          </Link>
        );
      })}

      {remaining > 0 && (
        <button
          type="button"
          onClick={() => setShown((n) => n + 1)}
          className="self-start rounded-lg border border-black/20 px-4 py-2 text-sm dark:border-white/25"
        >
          큐레이션 결과 더 보기 ({remaining})
        </button>
      )}

      {trace.length > 0 && (
        <details className="text-sm opacity-80">
          <summary className="cursor-pointer">큐레이터가 한 일</summary>
          <ol className="mt-2 list-decimal pl-5">
            {trace.map((t, i) => (
              <li key={i}>{t.summary}</li>
            ))}
            <li>답변</li>
          </ol>
        </details>
      )}
    </div>
  );
}
