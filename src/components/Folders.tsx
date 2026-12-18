"use client";

import Link from "next/link";
import { useArchive } from "@/lib/store";

function FolderShape() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 76" className="h-16 w-[5.5rem]">
      <path d="M4 10a6 6 0 0 1 6-6h24l8 8h48a6 6 0 0 1 6 6v8H4Z" fill="var(--folder-tab)" />
      <rect x="4" y="18" width="92" height="54" rx="6" fill="var(--folder)" />
    </svg>
  );
}

// 카테고리를 분홍 폴더로 보여준다. 누르면 모아보기에서 그 카테고리가 열린다.
export default function Folders() {
  const archive = useArchive();
  if (!archive) return null;
  return (
    <section aria-label="카테고리 폴더">
      <h2 className="mb-3 font-medium">카테고리</h2>
      <ul className="flex flex-wrap gap-x-5 gap-y-4">
        {archive.categories.map((c) => (
          <li key={c.id}>
            <Link href={`/browse?category=${encodeURIComponent(c.id)}`} className="flex w-24 flex-col items-center gap-1 rounded-lg p-1 hover:bg-black/5 dark:hover:bg-white/10">
              <FolderShape />
              <span className="max-w-full truncate text-sm">{c.name}</span>
              <span className="text-xs opacity-50">{archive.quotes.filter((q) => q.categoryIds.includes(c.id)).length}개</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
