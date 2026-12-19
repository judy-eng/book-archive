// 책/읽기 상태/기본 카테고리 저장 규칙을 가짜 localStorage로 검증한다. 실행: npm test
import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import { bookDates, bookStatus, booksByRecentQuote, notebookRows } from "../src/lib/books";
import type { ArchiveData } from "../src/lib/types";

const mem = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};
(globalThis as Record<string, unknown>).window = { addEventListener() {}, removeEventListener() {} };
let store: typeof import("../src/lib/store");
before(async () => {
  store = await import("../src/lib/store");
});
const load = (): ArchiveData => JSON.parse(mem.get(store.STORAGE_KEY)!);
const snap = () => {
  // useArchive 없이 현재 값을 읽는다: 변경 함수를 한 번 불러서 저장된 값을 확인하는 방식
  return load();
};

beforeEach(() => mem.clear());

test("새 보관함의 기본 카테고리는 7개 (첫 문장, 먹먹해지는 문장, 마지막 문장 포함)", () => {
  store.addCategory("임시"); // 저장을 일으킨다
  const names = snap().categories.map((c) => c.name);
  assert.deepEqual(names.slice(0, 7), ["감정", "실천", "다시 읽기", "재미있는 표현", "첫 문장", "먹먹해지는 문장", "마지막 문장"]);
});

test("예전 데이터에는 새 기본 카테고리를 한 번만 더하고, 지우면 되살아나지 않는다", () => {
  const old = { version: 1, books: [], quotes: [], categories: [1, 2, 3, 4].map((i) => ({ id: `default-${i}`, name: ["감정", "실천", "다시 읽기", "재미있는 표현"][i - 1], isDefault: true })) };
  mem.set(store.STORAGE_KEY, JSON.stringify(old));
  store.addCategory("임시");
  assert.equal(snap().categories.filter((c) => c.isDefault).length, 7);
  store.deleteCategory("default-5");
  store.addCategory("임시2");
  assert.ok(!snap().categories.some((c) => c.id === "default-5"), "지운 카테고리가 되살아남");
});

test("읽기 전인 책에 첫 문장을 기록하면 읽는 중이 되고, 이미 완독인 책은 그대로", () => {
  const a = store.addBook("책 A", undefined, { status: "before" });
  const b = store.addBook("책 B", undefined, { status: "done" });
  store.addQuote({ bookId: a.id, text: "문장", categoryIds: ["default-1"] });
  store.addQuote({ bookId: b.id, text: "문장", categoryIds: ["default-1"] });
  const books = snap().books;
  assert.equal(books.find((x) => x.id === a.id)!.status, "reading");
  assert.equal(books.find((x) => x.id === b.id)!.status, "done");
});

test("완독으로 바꾸면 완독일이 자동 기록되고, 되돌리면 지워지고, 이미 완독이면 날짜가 안 바뀐다", () => {
  const a = store.addBook("책 A");
  store.setBookStatus(a.id, "done");
  const first = snap().books[0].finishedAt;
  assert.ok(first);
  store.setBookStatus(a.id, "done");
  assert.equal(snap().books[0].finishedAt, first);
  store.setBookStatus(a.id, "reading");
  assert.equal(snap().books[0].finishedAt, undefined);
});

test("첫 필사일과 마지막 필사일은 문장 기록에서 자동으로 구한다", () => {
  const book = { id: "b", title: "t", createdAt: "2026-01-01T00:00:00Z" };
  const q = (id: string, at: string) => ({ id, bookId: "b", text: "x", categoryIds: [], createdAt: at, viewCount: 0 });
  const quotes = [q("1", "2026-03-05T00:00:00Z"), q("2", "2026-02-01T00:00:00Z"), q("3", "2026-04-10T00:00:00Z")];
  assert.deepEqual(bookDates({ ...book, finishedAt: "2026-05-01T00:00:00Z" }, quotes), {
    first: "2026-02-01T00:00:00Z", last: "2026-04-10T00:00:00Z", finished: "2026-05-01T00:00:00Z",
  });
  assert.deepEqual(bookDates(book, []), { first: undefined, last: undefined, finished: undefined });
});

test("읽기 상태: 저장된 값이 없으면 문장이 있으면 읽는 중, 없으면 읽기 전", () => {
  const book = { id: "b", title: "t", createdAt: "2026-01-01T00:00:00Z" };
  const quote = { id: "1", bookId: "b", text: "x", categoryIds: [], createdAt: "2026-01-02T00:00:00Z", viewCount: 0 };
  assert.equal(bookStatus(book, []), "before");
  assert.equal(bookStatus(book, [quote]), "reading");
  assert.equal(bookStatus({ ...book, status: "done" }, [quote]), "done");
});

test("최근 필사한 책 순서: 마지막 필사가 늦은 책이 앞, 필사 없는 책은 뒤", () => {
  const mk = (id: string, createdAt: string) => ({ id, title: id, createdAt });
  const books = [mk("a", "2026-01-01T00:00:00Z"), mk("b", "2026-01-02T00:00:00Z"), mk("c", "2026-01-03T00:00:00Z")];
  const q = (bookId: string, at: string) => ({ id: bookId + at, bookId, text: "x", categoryIds: [], createdAt: at, viewCount: 0 });
  const ordered = booksByRecentQuote(books, [q("a", "2026-06-01T00:00:00Z"), q("b", "2026-02-01T00:00:00Z")]);
  assert.deepEqual(ordered.map((b) => b.id), ["a", "b", "c"]);
});

test("책 정보 수정: 지정한 항목만 바뀌고 비운 항목은 지워진다", () => {
  const a = store.addBook("원래 제목", "저자", { genre: "시", coverUrl: "https://example.com/a.jpg" });
  store.updateBook(a.id, { title: "새 제목", coverUrl: "" });
  const b = snap().books[0];
  assert.equal(b.title, "새 제목");
  assert.equal(b.author, "저자");
  assert.equal(b.genre, "시");
  assert.equal(b.coverUrl, undefined);
});

test("필사노트 표: 최근 필사한 책 5권, 책마다 최근 문장 3개, 열 정보를 채운다", () => {
  const books = Array.from({ length: 7 }, (_, i) => ({ id: `b${i}`, title: `책${i}`, createdAt: `2026-01-0${i + 1}T00:00:00Z` }));
  const quotes = books.flatMap((b, i) =>
    Array.from({ length: 4 }, (_, j) => ({
      id: `${b.id}-${j}`, bookId: b.id, page: j + 1, text: `문장 ${b.id}-${j}`, categoryIds: ["c1", "없는분류"],
      createdAt: `2026-02-0${i + 1}T0${j}:00:00Z`, viewCount: 0,
    })),
  );
  const archive = { version: 1 as const, books, quotes, categories: [{ id: "c1", name: "감정", isDefault: true }] };
  const rows = notebookRows(archive);
  assert.equal(new Set(rows.map((r) => r.bookId)).size, 5, "책 5권");
  assert.equal(rows.length, 15, "책마다 3개");
  assert.deepEqual([...new Set(rows.map((r) => r.bookId))], ["b6", "b5", "b4", "b3", "b2"], "최근 필사한 책 순서");
  assert.deepEqual(rows.slice(0, 3).map((r) => r.page), [4, 3, 2], "책 안에서는 최근 문장이 먼저");
  assert.deepEqual(rows[0].categories, ["감정"], "없는 분류는 뺀다");
  assert.deepEqual(notebookRows({ ...archive, quotes: [] }), [], "문장이 없으면 빈 표");
});
