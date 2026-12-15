export type Book = {
  id: string;
  title: string;
  author?: string;
  createdAt: string; // ISO
};

export type Category = {
  id: string;
  name: string; // 예: "감정", "실천", "다시 읽기", "재미있는 표현"
  isDefault: boolean;
};

export type Quote = {
  id: string;
  bookId: string;
  page?: number;
  text: string;
  memo?: string;
  categoryIds: string[]; // 최소 1개
  createdAt: string;
  lastViewedAt?: string;
  viewCount: number;
  practicedAt?: string;
};

export type ArchiveData = {
  version: 1;
  books: Book[];
  categories: Category[];
  quotes: Quote[];
};
