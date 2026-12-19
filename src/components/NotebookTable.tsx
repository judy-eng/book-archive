"use client";

import Link from "next/link";
import { notebookGroups } from "@/lib/books";
import { useArchive } from "@/lib/store";
import { Icon, PageIcon, SectionHeader, Toggle } from "./notion";

// 분류 태그 색 (기본 카테고리는 정해진 색, 직접 만든 분류는 이름으로 고른다)
const TAG_COLORS = ["#f1f0ee", "#dbeddb", "#d3e5ef", "#eee0da", "#fdecc8", "#e8deee", "#f5e0e9"];
const tagColor = (id: string) => {
  const fixed = /^default-(\d)$/.exec(id);
  const n = fixed ? Number(fixed[1]) : [...id].reduce((s, c) => s + c.charCodeAt(0), 0);
  return TAG_COLORS[n % TAG_COLORS.length];
};

const cell = "border-t border-black/10 px-2.5 py-2 align-top dark:border-white/15";
const head = "px-2.5 py-2 text-left font-normal opacity-60";
const divider = "border-l border-black/10 dark:border-white/15";

/** 홈 오른쪽: 책별 필사 노트 표 (책 제목, 문장 분류, 페이지, 문장) */
export default function NotebookTable() {
  const archive = useArchive();
  if (!archive) return null;
  const groups = notebookGroups(archive);

  return (
    <section aria-label="필사노트" className="min-w-0">
      <SectionHeader caption="문장 필사" title="필사 노트" emoji="📓" href="/browse" />
      {groups.length === 0 ? (
        <p className="text-sm opacity-60">
          아직 필사한 문장이 없어요. <Link href="/quotes/new" className="underline">첫 문장을 기록</Link>해보세요.
        </p>
      ) : (
        groups.map((g, i) => (
          <Toggle
            key={g.bookId}
            open={i === 0}
            label={
              <>
                <PageIcon />
                <Link href={`/shelf/${g.bookId}`} className="hover:underline">{g.bookTitle}</Link>
                <span className="opacity-40">{g.rows.length}</span>
              </>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full table-fixed border-collapse text-sm">
                <thead>
                  <tr>
                    <th scope="col" className={`hidden w-32 sm:table-cell ${head}`}>책 제목</th>
                    <th scope="col" className={`w-24 sm:w-32 ${head} sm:border-l sm:border-black/10 dark:sm:border-white/15`}>문장 분류</th>
                    <th scope="col" className={`w-14 whitespace-nowrap sm:w-20 ${head} ${divider}`}>페이지</th>
                    <th scope="col" className={`${head} ${divider}`}>문장</th>
                  </tr>
                </thead>
                <tbody>
                  {g.rows.map((r) => (
                    <tr key={r.quoteId}>
                      <td className={`hidden sm:table-cell ${cell}`}>
                        <span className="flex gap-1.5">
                          <PageIcon />
                          <Link href={`/shelf/${g.bookId}`} className="break-keep underline decoration-black/20 underline-offset-4 dark:decoration-white/30">{g.bookTitle}</Link>
                        </span>
                      </td>
                      <td className={`${cell} sm:border-l`}>
                        <span className="flex flex-wrap gap-1">
                          {r.categories.map((c) => (
                            <span key={c.id} className="max-w-full truncate rounded px-1.5 text-[#32302c]" style={{ background: tagColor(c.id) }}>{c.name}</span>
                          ))}
                        </span>
                      </td>
                      <td className={`${cell} ${divider} text-right tabular-nums`}>{r.page ?? ""}</td>
                      <td className={`${cell} ${divider}`}>
                        <span className="flex gap-1.5">
                          <Icon d="M6 3h12v18l-6-4-6 4Z" />
                          <Link href={`/quotes/${r.quoteId}`} className="min-w-0 whitespace-pre-wrap break-words leading-relaxed hover:underline">{r.text}</Link>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Toggle>
        ))
      )}
    </section>
  );
}
