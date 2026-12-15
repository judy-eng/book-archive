import Link from "next/link";
import type { ArchiveData, Quote } from "@/lib/types";

export default function QuoteCard({ quote, archive }: { quote: Quote; archive: ArchiveData }) {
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
        <p className="whitespace-pre-wrap">{quote.text}</p>
        <p className="mt-2 text-sm opacity-60">
          {book?.title ?? "알 수 없는 책"}
          {quote.page ? ` · ${quote.page}쪽` : ""}
        </p>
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
