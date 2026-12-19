import type { FolderStyle } from "./folder";

export type ReadingStatus = "before" | "reading" | "done"; // 읽기 전 / 읽는 중 / 완독

export type Book = {
  id: string;
  title: string;
  author?: string;
  createdAt: string; // ISO
  genre?: string; // 예: 소설, 시, 에세이
  totalPages?: number; // 전체 쪽수 (진행률 계산용, 선택)
  coverUrl?: string; // 표지 이미지: 주소(https) 또는 올린 사진(data URL)
  status?: ReadingStatus; // 없으면 문장이 있는 책은 읽는 중, 없으면 읽기 전으로 본다
  finishedAt?: string; // 완독으로 바꾼 날 (ISO). 읽기 상태를 바꿀 때 자동으로 기록
};

export type Category = {
  id: string;
  name: string; // 예: "감정", "실천", "다시 읽기", "재미있는 표현"
  isDefault: boolean;
  folder?: FolderStyle; // 폴더 꾸미기 (없으면 기본 파란 폴더)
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
  categoriesVersion?: number; // 기본 카테고리를 몇 번째 목록까지 반영했는지 (지운 카테고리가 되살아나지 않게)
  books: Book[];
  categories: Category[];
  quotes: Quote[];
};
