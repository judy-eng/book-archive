"use client";

import { useState } from "react";
import { useArchive } from "@/lib/store";
import QuoteCard from "./QuoteCard";

type Tab = "category" | "book";

export default function Browse() {
  const archive = useArchive();
  const [tab, setTab] = useState<Tab>("category");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [bookId, setBookId] = useState<string | null>(null);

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
          전체 ({archive.quotes.length})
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
