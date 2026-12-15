"use client";

import { useSyncExternalStore } from "react";
import type { ArchiveData, Book, Category, Quote } from "./types";

export const STORAGE_KEY = "pilsa-archive-v1";

const DEFAULT_CATEGORY_NAMES = ["감정", "실천", "다시 읽기", "재미있는 표현"];

function defaultCategories(): Category[] {
  return DEFAULT_CATEGORY_NAMES.map((name, i) => ({
    id: `default-${i + 1}`,
    name,
    isDefault: true,
  }));
}

export function emptyArchive(): ArchiveData {
  return { version: 1, books: [], categories: defaultCategories(), quotes: [] };
}

function newId(): string {
  return crypto.randomUUID();
}

// ---- 외부 저장소 (localStorage) ----
// getSnapshot은 같은 값이면 같은 객체를 돌려줘야 하므로, 원문 문자열이 바뀔 때만 다시 파싱한다.
let cachedRaw: string | null | undefined;
let cachedData: ArchiveData = emptyArchive();
const listeners = new Set<() => void>();

function readSnapshot(): ArchiveData {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === cachedRaw) return cachedData;
  cachedRaw = raw;
  if (!raw) {
    cachedData = emptyArchive();
  } else {
    try {
      const parsed = JSON.parse(raw) as ArchiveData;
      cachedData = parsed.version === 1 ? parsed : emptyArchive();
    } catch {
      cachedData = emptyArchive();
    }
  }
  return cachedData;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // 다른 탭에서 바뀐 경우
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function write(next: ArchiveData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

/** 서버 렌더링과 첫 렌더링에서는 null (아직 불러오지 않음) */
export function useArchive(): ArchiveData | null {
  return useSyncExternalStore(subscribe, readSnapshot, () => null);
}

// ---- 변경 함수 ----
export function addBook(title: string, author?: string): Book {
  const book: Book = {
    id: newId(),
    title: title.trim(),
    author: author?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };
  const data = readSnapshot();
  write({ ...data, books: [...data.books, book] });
  return book;
}

export function addCategory(name: string): Category {
  const data = readSnapshot();
  const trimmed = name.trim();
  const existing = data.categories.find((c) => c.name === trimmed);
  if (existing) return existing;
  const category: Category = { id: newId(), name: trimmed, isDefault: false };
  write({ ...data, categories: [...data.categories, category] });
  return category;
}

export type NewQuoteInput = {
  bookId: string;
  page?: number;
  text: string;
  memo?: string;
  categoryIds: string[];
};

export function addQuote(input: NewQuoteInput): Quote {
  const quote: Quote = {
    id: newId(),
    bookId: input.bookId,
    page: input.page,
    text: input.text.trim(),
    memo: input.memo?.trim() || undefined,
    categoryIds: input.categoryIds,
    createdAt: new Date().toISOString(),
    viewCount: 0,
  };
  const data = readSnapshot();
  write({ ...data, quotes: [...data.quotes, quote] });
  return quote;
}
