"use client";

import Link from "next/link";
import { useState } from "react";
import type { ArchiveData, Quote } from "@/lib/types";
import { useArchive } from "@/lib/store";
import QuoteCard from "./QuoteCard";

type Tab = "category" | "book";

export default function Browse({ initialCategory, initialBook }: { initialCategory?: string; initialBook?: string }) {
  const archive = useArchive();
  const [tab, setTab] = useState<Tab>(initialBook ? "book" : "category");
  const [categoryId, setCategoryId] = useState<string | null>(initialCategory ?? null);
  const [bookId, setBookId] = useState<string | null>(initialBook ?? null);

  if (!archive) return <p className="opacity-60">불러오는 중…</p>;

  const items = tab === "category" ? archive.categories : archive.books;
  const selected = tab === "category" ? categoryId : bookId;
  const countOf = (id: string) =>
    archive.quotes.filter((q) =>
      tab === "category" ? q.categoryIds.includes(id) : q.bookId === id,
    ).length;
  const quotes = archive.quotes
    .filter((q) =>
      selected === null
        ? true
        : tab === "category"
          ? q.categoryIds.includes(selected)
          : q.bookId === selected,
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${
      active
        ? "border-foreground bg-foreground text-background"
        : "border-black/20 dark:border-white/25"
    }`;

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" className="flex gap-2">
        {(["category", "book"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={chip(tab === t)}
          >
            {t === "category" ? "카테고리별" : "책별"}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => (tab === "category" ? setCategoryId(null) : setBookId(null))}
          className={chip(selected === null)}
        >
          {tab === "category" ? "한눈에" : "전체"} ({archive.quotes.length})
        </button>
        {items.map((it) => {
          const label = "title" in it ? it.title : it.name;
          return (
            <button
              key={it.id}
              onClick={() => (tab === "category" ? setCategoryId(it.id) : setBookId(it.id))}
              className={chip(selected === it.id)}
            >
              {label} ({countOf(it.id)})
            </button>
          );
        })}
      </div>

      {quotes.length === 0 ? (
        <p className="opacity-60">해당하는 문장이 없어요.</p>
      ) : tab === "category" && selected === null ? (
        <CategoryOverview archive={archive} quotes={quotes} onOpen={setCategoryId} />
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

const PREVIEW_COUNT = 5;

/** 카테고리마다 카드 하나: 문장을 최대 5개씩 미리 보여준다. 여러 카테고리에 속한 문장은 각 카드에 나온다. */
function CategoryOverview({
  archive,
  quotes,
  onOpen,
}: {
  archive: ArchiveData;
  quotes: Quote[];
  onOpen: (id: string) => void;
}) {
  const known = new Set(archive.categories.map((c) => c.id));
  const groups = [
    ...archive.categories.map((c) => ({
      id: c.id as string | null,
      name: c.name,
      items: quotes.filter((q) => q.categoryIds.includes(c.id)),
    })),
    {
      id: null,
      name: "분류 없음",
      items: quotes.filter((q) => !q.categoryIds.some((id) => known.has(id))),
    },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {groups.map((g) => (
        <section
          key={g.id ?? "__none__"}
          className="flex min-w-0 flex-col gap-2 rounded-xl border border-black/10 p-4 dark:border-white/15"
        >
          <h2 className="font-medium">
            {g.name} <span className="text-sm font-normal opacity-60">{g.items.length}</span>
          </h2>
          <ul className="flex flex-col gap-1.5">
            {(g.id === null ? g.items : g.items.slice(0, PREVIEW_COUNT)).map((q) => (
              <li key={q.id}>
                <Link
                  href={`/quotes/${q.id}`}
                  className="block rounded-lg bg-black/5 px-3 py-2 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
                >
                  <p className="line-clamp-2 text-sm">{q.text}</p>
                  <p className="mt-0.5 truncate text-xs opacity-60">
                    {archive.books.find((b) => b.id === q.bookId)?.title ?? "알 수 없는 책"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
          {g.id !== null && g.items.length > PREVIEW_COUNT && (
            <button
              type="button"
              onClick={() => onOpen(g.id!)}
              className="self-start text-sm underline underline-offset-4 opacity-70"
            >
              {g.items.length}개 모두 보기
            </button>
          )}
        </section>
      ))}
    </div>
  );
}
