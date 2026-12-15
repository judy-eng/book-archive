import Link from "next/link";
import type { AgentAnswer as Answer, TraceStep } from "@/lib/agent/run";
import type { ArchiveData } from "@/lib/types";

// 문장은 quoteId로 저장된 원문을 불러와서 보여준다 (모델이 쓴 문장은 쓰지 않는다)
export default function AgentAnswer({
  answer,
  trace,
  archive,
}: {
  answer: Answer;
  trace: TraceStep[];
  archive: ArchiveData;
}) {
  return (
    <div className="flex flex-col gap-3">
      <p>{answer.summary}</p>

      {answer.myQuotes.map((m) => {
        const q = archive.quotes.find((x) => x.id === m.quoteId);
        if (!q) return null;
        const book = archive.books.find((b) => b.id === q.bookId);
        return (
          <Link
            key={m.quoteId}
            href={`/quotes/${q.id}`}
            className="block rounded-xl border border-black/10 p-4 dark:border-white/15"
          >
            <p className="whitespace-pre-wrap">{q.text}</p>
            <p className="mt-2 text-sm opacity-60">
              {book?.title ?? "알 수 없는 책"}
              {q.page ? ` · ${q.page}쪽` : ""}
            </p>
            {m.reason && <p className="mt-2 text-sm">💬 {m.reason}</p>}
          </Link>
        );
      })}

      {answer.externalItems.map((it) => (
        <a
          key={it.url}
          href={it.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block rounded-xl border border-black/10 p-4 dark:border-white/15"
        >
          <p className="font-medium">
            {it.type === "book" ? "📖" : "▶️"} {it.title}
          </p>
          {it.reason && <p className="mt-1 text-sm">{it.reason}</p>}
        </a>
      ))}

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
