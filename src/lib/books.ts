import type { ArchiveData, Book, Quote, ReadingStatus } from "./types";

export const VISIBLE_BOOKS = 10;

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

export type NotebookRow = { bookId: string; bookTitle: string; categories: string[]; page?: number; text: string; quoteId: string };

/** 홈 "필사노트" 표: 최근 필사한 책 5권, 책마다 최근 문장 3개까지. 열: 책 제목, 문장 분류, 페이지, 문장 */
export function notebookRows(archive: ArchiveData, bookLimit = 5, perBook = 3): NotebookRow[] {
  const rows: NotebookRow[] = [];
  const recent = booksByRecentQuote(archive.books, archive.quotes)
    .filter((b) => archive.quotes.some((q) => q.bookId === b.id))
    .slice(0, bookLimit);
  for (const book of recent) {
    const quotes = archive.quotes
      .filter((q) => q.bookId === book.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, perBook);
    for (const q of quotes) {
      rows.push({
        bookId: book.id,
        bookTitle: book.title,
        categories: q.categoryIds.map((id) => archive.categories.find((c) => c.id === id)?.name).filter((n): n is string => Boolean(n)),
        page: q.page,
        text: q.text,
        quoteId: q.id,
      });
    }
  }
  return rows;
}
