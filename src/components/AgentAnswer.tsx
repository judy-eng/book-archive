"use client";

import Link from "next/link";
import { useState } from "react";
import type { AgentAnswer as Answer, ExternalItem, TraceStep } from "@/lib/agent/run";
import type { ArchiveData } from "@/lib/types";

type Result =
  | { kind: "quote"; quoteId: string; reason: string; evidence: string }
  | { kind: "external"; item: ExternalItem };

const card = "block border-t border-black/15 py-6 dark:border-white/20";
const basisText = "mt-3 border-l border-foreground/40 pl-3 text-sm opacity-70";

const squash = (t: string) => t.replace(/[\s\p{P}\p{S}]+/gu, "");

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
      .map((m) => ({ kind: "quote" as const, quoteId: m.quoteId, reason: m.reason, evidence: m.evidence })),
    ...answer.externalItems.map((item) => ({ kind: "external" as const, item })),
  ];
  const remaining = results.length - shown;

  return (
    <div className="flex flex-col gap-3">
      {answer.summary && (
        <div className="border-l-2 border-foreground pl-4">
          <p className="text-xs opacity-60">글벗의 한마디</p>
          <p className="mt-1 leading-loose">{answer.summary}</p>
        </div>
      )}

      {results.slice(0, shown).map((r) => {
        if (r.kind === "external") return <ExternalCard key={r.item.url} item={r.item} archive={archive} />;
        const q = archive.quotes.find((x) => x.id === r.quoteId)!;
        const book = archive.books.find((b) => b.id === q.bookId);
        return (
          <Link key={r.quoteId} href={`/quotes/${q.id}`} className={card}>
            <p className="whitespace-pre-wrap text-lg leading-loose">{q.text}</p>
            <p className="mt-2 text-sm opacity-60">
              {book?.title ?? "알 수 없는 책"}
              {q.page ? ` · ${q.page}쪽` : ""}
            </p>
            {/* 근거가 문장 전체와 같으면 같은 글을 두 번 보여주지 않는다 */}
            {squash(r.evidence) !== squash(q.text) && <p className={basisText}>근거: “{r.evidence}”</p>}
            <p className="mt-2 text-sm">{r.reason}</p>
            <p className="mt-2 text-sm text-sky-700 underline underline-offset-4 dark:text-sky-400">
              원래 기록 보기 →
            </p>
          </Link>
        );
      })}

      {remaining > 0 && (
        <button
          type="button"
          onClick={() => setShown((n) => n + 1)}
          className="self-start border border-black/30 px-4 py-2 text-sm dark:border-white/30"
        >
          큐레이션 결과 더 보기 ({remaining})
        </button>
      )}

      {trace.length > 0 && (
        <details className="text-sm opacity-80">
          <summary className="cursor-pointer">글벗이 한 일</summary>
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

/** 책/영상 추천. 취향의 근거가 있으면 내 문장을 함께 보여주고, 없으면 "일반 추천"으로 표시한다. */
function ExternalCard({ item, archive }: { item: ExternalItem; archive: ArchiveData }) {
  const basis = item.basedOn
    .map((id) => archive.quotes.find((q) => q.id === id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  return (
    <div className="relative flex flex-col gap-3 border-t border-black/15 py-6 dark:border-white/20">
      <a href={item.url} target="_blank" rel="noopener noreferrer" className="group block">
        {/* 마우스를 올리거나 키보드로 가면 나타나는 "이동" 탭 */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 right-0 bg-sky-500 px-2.5 py-0.5 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          이동
        </span>
        <p className="font-medium decoration-2 underline-offset-4 group-hover:text-sky-600 group-hover:underline group-focus-visible:text-sky-600 group-focus-visible:underline dark:group-hover:text-sky-400 dark:group-focus-visible:text-sky-400">
          {item.title}
        </p>
        {item.by && <p className="mt-0.5 text-sm opacity-60">{item.by}</p>}
        <p className="mt-1 text-xs opacity-60">{item.type === "book" ? "책 · 카카오 도서 검색에서 확인" : "영상 · YouTube 검색에서 확인"}</p>
        <p className={basisText}>근거: “{item.evidence}”</p>
        <p className="mt-2 text-sm">{item.reason}</p>
      </a>

      {item.general ? (
        <p className="self-start border border-amber-700/50 px-2 py-0.5 text-xs text-amber-900 dark:text-amber-200">
          일반 추천 · 내 문장과는 관련이 없어요
        </p>
      ) : (
        <div className="flex flex-col gap-1.5 border-t border-black/10 pt-3 dark:border-white/15">
          <p className="text-xs opacity-60">내 취향의 근거가 된 문장</p>
          {basis.map((q) => (
            <Link
              key={q.id}
              href={`/quotes/${q.id}`}
              className="border-l border-foreground/40 pl-3 text-sm hover:underline"
            >
              “{q.text}”
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
