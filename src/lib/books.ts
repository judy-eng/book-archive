import type { Book } from "./types";

export const VISIBLE_BOOKS = 10;

/** 최근 등록한 책이 앞에 오도록 정렬한다 (등록 시각이 같거나 없으면 나중에 추가된 책이 앞) */
export function recentFirst(books: Book[]): Book[] {
  return [...books].reverse().sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

/** 선택 목록에 보여줄 책: 최근 10권. 이미 고른 책이 10권 밖이면 그 책도 넣는다. */
export function booksToShow(books: Book[], selectedId: string, showAll: boolean): Book[] {
  const sorted = recentFirst(books);
  if (showAll) return sorted;
  return sorted.filter((b, i) => i < VISIBLE_BOOKS || b.id === selectedId);
}
