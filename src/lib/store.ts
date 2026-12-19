"use client";

import { useSyncExternalStore } from "react";
import type { FolderStyle } from "./folder";
import type { ArchiveData, Book, Category, Quote, ReadingStatus } from "./types";
export { validateArchive } from "./validate";

export const STORAGE_KEY = "pilsa-archive-v1";

const DEFAULT_CATEGORY_NAMES = ["감정", "실천", "다시 읽기", "재미있는 표현", "첫 문장", "먹먹해지는 문장", "마지막 문장"];
const CATEGORIES_VERSION = 2; // 2: 첫 문장, 먹먹해지는 문장, 마지막 문장 추가

function defaultCategories(): Category[] {
  return DEFAULT_CATEGORY_NAMES.map((name, i) => ({
    id: `default-${i + 1}`,
    name,
    isDefault: true,
  }));
}

export function emptyArchive(): ArchiveData {
  return { version: 1, categoriesVersion: CATEGORIES_VERSION, books: [], categories: defaultCategories(), quotes: [] };
}

/** 예전에 저장한 데이터에 새 기본 카테고리를 한 번만 더해준다 (이후 사용자가 지우면 되살리지 않는다) */
export function withNewDefaults(data: ArchiveData): ArchiveData {
  if ((data.categoriesVersion ?? 1) >= CATEGORIES_VERSION) return data;
  const missing = defaultCategories().filter((d) => !data.categories.some((c) => c.id === d.id || c.name === d.name));
  return { ...data, categoriesVersion: CATEGORIES_VERSION, categories: [...data.categories, ...missing] };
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
      cachedData = parsed.version === 1 ? withNewDefaults(parsed) : emptyArchive();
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

/** 화면 밖(계정 동기화)에서 읽고 지켜볼 때 */
export const getArchive = (): ArchiveData => readSnapshot();
export const subscribeArchive = (listener: () => void) => subscribe(listener);

/** 서버 렌더링과 첫 렌더링에서는 null (아직 불러오지 않음) */
export function useArchive(): ArchiveData | null {
  return useSyncExternalStore(subscribe, readSnapshot, () => null);
}

// ---- 변경 함수 ----
export type BookExtras = { genre?: string; coverUrl?: string; status?: ReadingStatus; totalPages?: number };

export function addBook(title: string, author?: string, extras: BookExtras = {}): Book {
  const book: Book = {
    id: newId(),
    title: title.trim(),
    author: author?.trim() || undefined,
    createdAt: new Date().toISOString(),
    genre: extras.genre || undefined,
    coverUrl: extras.coverUrl || undefined,
    status: extras.status,
    totalPages: extras.totalPages,
    finishedAt: extras.status === "done" ? new Date().toISOString() : undefined,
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
  // 읽기 전인 책에 첫 문장을 기록하면 읽는 중으로 바뀐다. (첫/마지막 필사일은 문장 기록에서 자동으로 구한다)
  const books = data.books.map((b) =>
    b.id === input.bookId && (b.status ?? "before") === "before" ? { ...b, status: "reading" as const } : b,
  );
  write({ ...data, books, quotes: [...data.quotes, quote] });
  return quote;
}

// ---- 수정·삭제·보기 기록 ----
export const PRACTICE_CATEGORY_ID = "default-2"; // 기본 카테고리 "실천"

function mutate(fn: (data: ArchiveData) => ArchiveData) {
  write(fn(readSnapshot()));
}

/** 책 정보(제목, 저자, 장르, 표지)를 고친다 */
export function updateBook(id: string, patch: { title?: string; author?: string; genre?: string; coverUrl?: string; totalPages?: number }) {
  mutate((d) => ({
    ...d,
    books: d.books.map((b) =>
      b.id === id
        ? {
            ...b,
            title: patch.title?.trim() || b.title,
            author: "author" in patch ? patch.author?.trim() || undefined : b.author,
            genre: "genre" in patch ? patch.genre || undefined : b.genre,
            coverUrl: "coverUrl" in patch ? patch.coverUrl || undefined : b.coverUrl,
            totalPages: "totalPages" in patch ? patch.totalPages : b.totalPages,
          }
        : b,
    ),
  }));
}

/** 책을 지우면 그 책의 문장도 함께 지운다 */
export function deleteBook(id: string) {
  mutate((d) => ({ ...d, books: d.books.filter((b) => b.id !== id), quotes: d.quotes.filter((q) => q.bookId !== id) }));
}

/** 읽기 상태를 바꾼다. 완독으로 바꾸면 완독일이 자동으로 기록되고, 다른 상태로 되돌리면 지워진다. */
export function setBookStatus(id: string, status: ReadingStatus) {
  const now = new Date().toISOString();
  mutate((d) => ({
    ...d,
    books: d.books.map((b) =>
      b.id === id
        ? { ...b, status, finishedAt: status === "done" ? (b.status === "done" && b.finishedAt ? b.finishedAt : now) : undefined }
        : b,
    ),
  }));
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

/** 폴더 꾸미기 저장 */
export function setFolderStyle(id: string, folder: FolderStyle) {
  mutate((d) => ({ ...d, categories: d.categories.map((c) => (c.id === id ? { ...c, folder } : c)) }));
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
export function replaceArchive(data: ArchiveData) {
  write(data);
}

export function clearArchive() {
  write(emptyArchive());
}

/** 에이전트가 보여준 문장의 lastViewedAt을 갱신한다 (조회 수는 올리지 않는다) */
export function touchViewed(ids: string[]) {
  if (ids.length === 0) return;
  const now = new Date().toISOString();
  const set = new Set(ids);
  mutate((d) => ({
    ...d,
    quotes: d.quotes.map((q) => (set.has(q.id) ? { ...q, lastViewedAt: now } : q)),
  }));
}
