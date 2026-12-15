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

// ---- 수정·삭제·보기 기록 ----
export const PRACTICE_CATEGORY_ID = "default-2"; // 기본 카테고리 "실천"

function mutate(fn: (data: ArchiveData) => ArchiveData) {
  write(fn(readSnapshot()));
}

export function updateQuote(id: string, input: NewQuoteInput) {
  mutate((d) => ({
    ...d,
    quotes: d.quotes.map((q) =>
      q.id === id
        ? {
            ...q,
            bookId: input.bookId,
            page: input.page,
            text: input.text.trim(),
            memo: input.memo?.trim() || undefined,
            categoryIds: input.categoryIds,
          }
        : q,
    ),
  }));
}

export function deleteQuote(id: string) {
  mutate((d) => ({ ...d, quotes: d.quotes.filter((q) => q.id !== id) }));
}

/** 상세 보기를 열었을 때 호출: lastViewedAt과 viewCount를 갱신한다 */
export function markViewed(id: string) {
  const now = new Date().toISOString();
  mutate((d) => ({
    ...d,
    quotes: d.quotes.map((q) =>
      q.id === id ? { ...q, lastViewedAt: now, viewCount: q.viewCount + 1 } : q,
    ),
  }));
}

export function setPracticed(id: string, practiced: boolean) {
  const now = new Date().toISOString();
  mutate((d) => ({
    ...d,
    quotes: d.quotes.map((q) =>
      q.id === id ? { ...q, practicedAt: practiced ? now : undefined } : q,
    ),
  }));
}

// ---- 카테고리 관리 ----
/** 성공하면 null, 실패하면 이유를 돌려준다 */
export function renameCategory(id: string, name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "이름을 입력해주세요.";
  const data = readSnapshot();
  if (data.categories.some((c) => c.id !== id && c.name === trimmed)) {
    return "이미 있는 카테고리 이름이에요.";
  }
  mutate((d) => ({
    ...d,
    categories: d.categories.map((c) => (c.id === id ? { ...c, name: trimmed } : c)),
  }));
  return null;
}

/** 문장이 달린 카테고리를 지우면 그 문장에서 해당 카테고리만 빠진다 */
export function deleteCategory(id: string) {
  mutate((d) => ({
    ...d,
    categories: d.categories.filter((c) => c.id !== id),
    quotes: d.quotes.map((q) => ({
      ...q,
      categoryIds: q.categoryIds.filter((c) => c !== id),
    })),
  }));
}

// ---- 데이터 관리 ----
export function validateArchive(value: unknown): ArchiveData | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Partial<ArchiveData>;
  if (v.version !== 1) return null;
  if (!Array.isArray(v.books) || !Array.isArray(v.categories) || !Array.isArray(v.quotes)) {
    return null;
  }
  const ok =
    v.books.every((b) => b && typeof b.id === "string" && typeof b.title === "string") &&
    v.categories.every((c) => c && typeof c.id === "string" && typeof c.name === "string") &&
    v.quotes.every(
      (q) =>
        q &&
        typeof q.id === "string" &&
        typeof q.bookId === "string" &&
        typeof q.text === "string" &&
        Array.isArray(q.categoryIds) &&
        typeof q.viewCount === "number",
    );
  return ok ? (v as ArchiveData) : null;
}

export function replaceArchive(data: ArchiveData) {
  write(data);
}

export function clearArchive() {
  write(emptyArchive());
}
