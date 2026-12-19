"use client";

import Link from "next/link";
import { useState } from "react";
import { recentFirst } from "@/lib/books";
import { useArchive } from "@/lib/store";
import type { ArchiveData, Book } from "@/lib/types";
import FolderArt from "./FolderArt";
import FolderEditor from "./FolderEditor";
import QuoteCard from "./QuoteCard";

export const UNCATEGORIZED = "none";

const tabClass = (on: boolean) =>
  `rounded-full border px-3 py-1 text-sm ${on ? "border-foreground bg-foreground text-background" : "border-black/20 dark:border-white/25"}`;

/** 모아보기: 카테고리별(폴더) / 책별(펼친 책). 폴더를 누르면 ?category=<id>로 들어간다. */
export default function Browse({ tab, categoryId }: { tab: "category" | "book"; categoryId?: string }) {
  const archive = useArchive();
  if (!archive) return <p className="opacity-60">불러오는 중…</p>;

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="모아보기 방식" className="flex gap-2">
        <Link href="/browse" aria-current={tab === "category" ? "page" : undefined} className={tabClass(tab === "category")}>카테고리별</Link>
        <Link href="/browse?tab=book" aria-current={tab === "book" ? "page" : undefined} className={tabClass(tab === "book")}>책별</Link>
      </nav>
      {tab === "book" ? (
        <BookSpreads archive={archive} />
      ) : categoryId ? (
        <FolderView archive={archive} id={categoryId} />
      ) : (
        <Folders archive={archive} />
      )}
    </div>
  );
}

function inCategory(archive: ArchiveData, id: string) {
  const known = new Set(archive.categories.map((c) => c.id));
  return archive.quotes
    .filter((q) => (id === UNCATEGORIZED ? !q.categoryIds.some((c) => known.has(c)) : q.categoryIds.includes(id)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function Folders({ archive }: { archive: ArchiveData }) {
  const [decorating, setDecorating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = archive.categories.find((c) => c.id === editingId);
  const loose = inCategory(archive, UNCATEGORIZED).length;
  const items = [
    ...archive.categories.map((c) => ({ id: c.id, name: c.name, folder: c.folder as unknown })),
    ...(loose > 0 ? [{ id: UNCATEGORIZED, name: "분류 없음", folder: { color: "white" } as unknown }] : []),
  ];
  const tile = "flex w-full flex-col items-center gap-1 rounded-xl p-2 text-center hover:bg-black/5 dark:hover:bg-white/10";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm opacity-60">{decorating ? "꾸밀 폴더를 눌러주세요." : "폴더를 눌러 문장을 볼 수 있어요."}</p>
        <button
          type="button"
          aria-pressed={decorating}
          onClick={() => {
            setDecorating((v) => !v);
            setEditingId(null);
          }}
          className={tabClass(decorating)}
        >
          🎨 폴더 꾸미기
        </button>
      </div>
      {editing && <FolderEditor category={editing} onClose={() => setEditingId(null)} />}
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
        {items.map((it) => {
          const body = (
            <>
              <FolderArt style={it.folder} className="w-full max-w-28" />
              <span className="break-keep text-sm leading-snug">{it.name}</span>
              <span className="text-xs opacity-50">{inCategory(archive, it.id).length}개</span>
            </>
          );
          return (
            <li key={it.id}>
              {decorating && it.id !== UNCATEGORIZED ? (
                <button type="button" onClick={() => setEditingId(it.id)} aria-label={`${it.name} 폴더 꾸미기`} className={`${tile} outline-dashed outline-1 outline-black/25 dark:outline-white/30`}>
                  {body}
                </button>
              ) : (
                <Link href={`/browse?category=${encodeURIComponent(it.id)}`} className={tile}>
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FolderView({ archive, id }: { archive: ArchiveData; id: string }) {
  const category = archive.categories.find((c) => c.id === id);
  const name = category?.name ?? (id === UNCATEGORIZED ? "분류 없음" : null);
  if (name === null) return <p className="opacity-60">폴더를 찾을 수 없어요. <Link href="/browse" className="underline">폴더 목록으로</Link></p>;
  const quotes = inCategory(archive, id);

  return (
    <div className="flex flex-col gap-4">
      <Link href="/browse" className="self-start text-sm underline underline-offset-4 opacity-70">← 폴더 목록</Link>
      <div className="flex items-center gap-3">
        <FolderArt style={category?.folder ?? { color: "white" }} className="w-20" />
        <h2 className="text-lg font-semibold">
          {name} <span className="text-sm font-normal opacity-60">{quotes.length}</span>
        </h2>
      </div>
      {quotes.length === 0 ? (
        <p className="opacity-60">이 폴더는 아직 비어 있어요.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {quotes.map((q) => (
            <QuoteCard key={q.id} quote={q} archive={archive} />
          ))}
        </ul>
      )}
    </div>
  );
}

// ---- 책별: 펼친 책 모양. 왼쪽 절반은 표지, 오른쪽 절반은 문장 미리보기 ----
function BookSpreads({ archive }: { archive: ArchiveData }) {
  const books = recentFirst(archive.books);
  if (books.length === 0) return <p className="opacity-60">아직 책이 없어요. <Link href="/shelf" className="underline">책장에서 추가</Link>해보세요.</p>;
  return (
    <ul className="grid gap-5 rounded-2xl bg-[#0d0d0d] p-4 sm:grid-cols-2 sm:p-6">
      {books.map((b) => (
        <Spread key={b.id} book={b} archive={archive} />
      ))}
    </ul>
  );
}

function Spread({ book, archive }: { book: Book; archive: ArchiveData }) {
  const quotes = archive.quotes.filter((q) => q.bookId === book.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <li>
      <Link href={`/shelf/${book.id}`} aria-label={`${book.title}, 문장 ${quotes.length}개`} className="grid aspect-[4/3] grid-cols-2 overflow-hidden rounded-[3px] bg-white text-[#1d1d1d] shadow-lg transition-transform hover:-translate-y-1">
        {book.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- 사용자가 고른 외부 주소 또는 올린 사진
          <img src={book.coverUrl} alt="" referrerPolicy="no-referrer" loading="lazy" className="h-full min-h-0 w-full object-cover" />
        ) : (
          <span className="flex min-h-0 items-end bg-gradient-to-b from-[#fbd3e6] to-[#ef62a6] p-3 font-[family-name:var(--font-noto)] text-lg font-black leading-tight text-white break-keep">
            <span className="line-clamp-5">{book.title}</span>
          </span>
        )}
        <span className="flex min-h-0 flex-col gap-2 overflow-hidden p-3 shadow-[inset_10px_0_12px_-10px_rgba(0,0,0,0.35)] sm:p-4">
          <span className="truncate text-[11px] font-bold text-[#e0408c]">{book.title}</span>
          <span
            className={`line-clamp-4 break-keep font-[family-name:var(--font-noto)] text-sm font-bold leading-relaxed text-[#d92d7e] ${
              (quotes[0]?.text.length ?? 0) > 40 ? "[mask-image:linear-gradient(to_bottom,black_55%,transparent)]" : ""
            }`}
          >
            {quotes[0] ? `“${quotes[0].text}”` : "아직 필사한 문장이 없어요"}
          </span>
          <span className="mt-auto flex justify-between gap-2 text-[11px] opacity-60">
            <span className="truncate">{book.author ?? ""}</span>
            <span className="shrink-0">문장 {quotes.length}</span>
          </span>
        </span>
      </Link>
    </li>
  );
}
