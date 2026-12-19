"use client";

import Link from "next/link";
import { notebookRows } from "@/lib/books";
import { useArchive } from "@/lib/store";

/** 홈의 필사노트: 최근 필사한 책 5권의 문장을 표로 보여준다 */
export default function NotebookTable() {
  const archive = useArchive();
  if (!archive) return null;
  const rows = notebookRows(archive);

  return (
    <section aria-label="필사노트">
      <h2 className="mb-3 font-medium">필사노트</h2>
      {rows.length === 0 ? (
        <p className="opacity-60">아직 필사한 문장이 없어요.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-black/10 dark:border-white/15">
          <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-black/5 dark:bg-white/10">
                <th scope="col" className="w-40 px-3 py-2 font-medium">책 제목</th>
                <th scope="col" className="w-36 px-3 py-2 font-medium">문장 분류</th>
                <th scope="col" className="w-20 whitespace-nowrap px-3 py-2 font-medium">페이지</th>
                <th scope="col" className="px-3 py-2 font-medium">문장</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const firstOfBook = i === 0 || rows[i - 1].bookId !== r.bookId;
                return (
                  <tr key={r.quoteId} className={`align-top ${firstOfBook ? "border-t border-black/15 dark:border-white/20" : "border-t border-black/5 dark:border-white/10"}`}>
                    <td className="px-3 py-2 font-medium">
                      <Link href={`/shelf/${r.bookId}`} className="hover:underline">{r.bookTitle}</Link>
                    </td>
                    <td className="px-3 py-2 opacity-80">{r.categories.join(", ") || "-"}</td>
                    <td className="px-3 py-2 opacity-80">{r.page ?? "-"}</td>
                    <td className="px-3 py-2">
                      <Link href={`/quotes/${r.quoteId}`} className="line-clamp-2 hover:underline">{r.text}</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
