import type { ArchiveData, Book, Quote, ReadingStatus } from "./types";

export const VISIBLE_BOOKS = 10;

/** 입력칸의 글자를 쪽수로. 1 이상의 정수가 아니면 undefined */
export function parsePages(value: string): number | undefined {
  const n = Number(value);
  return value.trim() && Number.isInteger(n) && n > 0 ? n : undefined;
}

export const DUPLICATE_MESSAGE = "이미 책장에 있는 책입니다. 재등록 하시겠어요?";

/** 같은 책 찾기: 띄어쓰기와 대소문자를 빼고 제목이 같고, 저자를 둘 다 적었다면 저자도 같아야 한다 */
export function findSameBook(books: Book[], title: string, author?: string): Book | undefined {
  const key = (v?: string) => (v ?? "").normalize("NFC").replace(/\s+/g, "").toLowerCase();
  if (!key(title)) return undefined;
  return books.find((b) => key(b.title) === key(title) && (!key(b.author) || !key(author) || key(b.author) === key(author)));
}

export const GENRES = ["소설", "시", "에세이", "인문", "자기계발", "과학", "역사", "경제·경영", "예술", "기타"] as const;

export const STATUS_LABEL: Record<ReadingStatus, string> = {
  before: "읽기 전",
  reading: "읽는 중",
  done: "완독",
};
export const STATUS_ORDER: ReadingStatus[] = ["before", "reading", "done"];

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

/** 읽기 상태. 저장된 값이 없으면 문장이 있는 책은 읽는 중, 없으면 읽기 전 */
export function bookStatus(book: Book, quotes: Quote[]): ReadingStatus {
  if (book.status) return book.status;
  return quotes.some((q) => q.bookId === book.id) ? "reading" : "before";
}

/** 첫 필사일, 마지막 필사일은 이 책의 문장 기록에서 자동으로 구한다. 완독일은 완독으로 바꿀 때 저장된 날. */
export function bookDates(book: Book, quotes: Quote[]) {
  const times = quotes.filter((q) => q.bookId === book.id).map((q) => q.createdAt).sort();
  return { first: times[0], last: times[times.length - 1], finished: book.finishedAt };
}

/** 최근에 필사한 책 순서 (마지막 필사일이 늦은 책이 앞, 필사가 없는 책은 등록일 기준으로 뒤쪽) */
export function booksByRecentQuote(books: Book[], quotes: Quote[]): Book[] {
  const last = new Map<string, string>();
  for (const q of quotes) if ((last.get(q.bookId) ?? "") < q.createdAt) last.set(q.bookId, q.createdAt);
  const withQuotes = books.filter((b) => last.has(b.id)).sort((a, b) => last.get(b.id)!.localeCompare(last.get(a.id)!));
  return [...withQuotes, ...recentFirst(books.filter((b) => !last.has(b.id)))];
}

/**
 * 진행률(%). 완독은 100, 읽기 전은 0. 읽는 중이면 필사한 가장 뒤쪽 페이지 / 전체 쪽수.
 * 전체 쪽수를 모르면 알 수 없어서 null. 완독 표시 전에는 99를 넘기지 않는다.
 */
export function readingProgress(book: Book, quotes: Quote[]): number | null {
  const status = bookStatus(book, quotes);
  if (status === "done") return 100;
  if (status === "before") return 0;
  if (!book.totalPages) return null;
  const furthest = Math.max(0, ...quotes.filter((q) => q.bookId === book.id).map((q) => q.page ?? 0));
  return Math.min(99, Math.round((furthest / book.totalPages) * 100));
}

export type NotebookRow = { quoteId: string; categories: { id: string; name: string }[]; page?: number; text: string };
export type NotebookGroup = { bookId: string; bookTitle: string; latestId: string; rows: NotebookRow[] };

/** 홈 "필사 노트": 최근 필사한 책 5권. 책 안에서는 페이지 순(페이지 없는 문장은 뒤에 기록한 순). */
export function notebookGroups(archive: ArchiveData, bookLimit = 5): NotebookGroup[] {
  return booksByRecentQuote(archive.books, archive.quotes)
    .filter((b) => archive.quotes.some((q) => q.bookId === b.id))
    .slice(0, bookLimit)
    .map((book) => ({
      bookId: book.id,
      bookTitle: book.title,
      // 접어 두었을 때 보여줄 한 문장: 가장 최근에 쓴 것
      latestId: [...archive.quotes].filter((q) => q.bookId === book.id).sort((x, y) => y.createdAt.localeCompare(x.createdAt))[0].id,
      rows: archive.quotes
        .filter((q) => q.bookId === book.id)
        .sort((a, b) => (a.page ?? Infinity) - (b.page ?? Infinity) || a.createdAt.localeCompare(b.createdAt))
        .map((q) => ({
          quoteId: q.id,
          categories: q.categoryIds.flatMap((id) => archive.categories.filter((c) => c.id === id).map((c) => ({ id: c.id, name: c.name }))),
          page: q.page,
          text: q.text,
        })),
    }));
}
