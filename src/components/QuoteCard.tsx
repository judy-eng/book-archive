import Link from "next/link";
import type { ArchiveData, Quote } from "@/lib/types";
import Highlight from "./Highlight";

export default function QuoteCard({
  quote,
  archive,
  highlight = [],
}: {
  quote: Quote;
  archive: ArchiveData;
  highlight?: string[];
}) {
  const book = archive.books.find((b) => b.id === quote.bookId);
  const names = quote.categoryIds
    .map((id) => archive.categories.find((c) => c.id === id)?.name)
    .filter((n): n is string => Boolean(n));

  return (
    <li>
      <Link
        href={`/quotes/${quote.id}`}
        className="block rounded-xl border border-black/10 p-4 dark:border-white/15"
      >
        <p className="whitespace-pre-wrap">
          <Highlight text={quote.text} terms={highlight} />
        </p>
        <p className="mt-2 text-sm opacity-60">
          <Highlight text={book?.title ?? "알 수 없는 책"} terms={highlight} />
          {quote.page ? ` · ${quote.page}쪽` : ""}
        </p>
        {highlight.length > 0 && quote.memo && (
          <p className="mt-2 whitespace-pre-wrap rounded-lg bg-black/5 p-2 text-sm dark:bg-white/10">
            <Highlight text={quote.memo} terms={highlight} />
          </p>
        )}
        <p className="mt-1 flex flex-wrap gap-1.5 text-xs">
          {names.length === 0 && <span className="opacity-50">분류 없음</span>}
          {names.map((n) => (
            <span key={n} className="rounded-full bg-black/5 px-2 py-0.5 dark:bg-white/10">
              {n}
            </span>
          ))}
        </p>
      </Link>
    </li>
  );
}
