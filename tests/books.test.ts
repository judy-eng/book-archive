import assert from "node:assert/strict";
import { test } from "node:test";
import { booksToShow, findSameBook } from "../src/lib/books";

const books = Array.from({ length: 13 }, (_, i) => ({
  id: `b${i + 1}`,
  title: `책 ${i + 1}`,
  createdAt: `2026-12-${String(i + 1).padStart(2, "0")}T00:00:00Z`,
}));
const ids = (b: { id: string }[]) => b.map((x) => x.id);

test("책 선택 목록: 최근 등록한 순서로 10권", () => {
  assert.deepEqual(ids(booksToShow(books, "", false)), ["b13", "b12", "b11", "b10", "b9", "b8", "b7", "b6", "b5", "b4"]);
});

test("책 선택 목록: 더 보기를 누르면 전부, 고른 책이 10권 밖이면 그 책도 포함", () => {
  assert.equal(booksToShow(books, "", true).length, 13);
  assert.deepEqual(ids(booksToShow(books, "b2", false)).slice(-2), ["b4", "b2"]);
});

test("책 선택 목록: 저장 순서와 상관없이 등록 시각으로 정렬", () => {
  assert.deepEqual(ids(booksToShow([books[5], books[0], books[9]], "", false)), ["b10", "b6", "b1"]);
});

test("같은 책 찾기: 띄어쓰기·대소문자를 무시하고, 저자를 둘 다 적었으면 저자도 비교한다", () => {
  const books = [{ id: "1", title: "Little Prince", author: "생텍쥐페리", createdAt: "" }, { id: "2", title: "진달래꽃", createdAt: "" }];
  assert.equal(findSameBook(books, " little  prince ")?.id, "1");
  assert.equal(findSameBook(books, "진달래 꽃", "김소월")?.id, "2");
  assert.equal(findSameBook(books, "Little Prince", "다른 사람"), undefined);
  assert.equal(findSameBook(books, "  "), undefined);
});
