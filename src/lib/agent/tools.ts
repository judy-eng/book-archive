// 에이전트가 쓰는 도구 중 "내 아카이브" 쪽. AI를 부르지 않는 순수 함수라서 따로 테스트할 수 있다.
import type { ArchiveData, Quote } from "../types";

const DAY = 24 * 60 * 60 * 1000;
const MAX_RESULTS = 10;
const MAX_KEYWORDS = 12;
const PRACTICE_CATEGORY_ID = "default-2";
const PRACTICE_CATEGORY_NAME = "실천";

export type QuoteHit = {
  quoteId: string;
  text: string;
  memo: string | null;
  book: string;
  author: string | null;
  page: number | null;
  categories: string[];
  lastViewedAt: string | null;
  daysUnseen: number; // 본 적이 없으면 기록한 날부터 센다
  neverViewed: boolean;
  viewCount: number;
  isPracticeQuote: boolean;
  practiced: boolean;
};

export type SearchResult = { count: number; quotes: QuoteHit[] };

function isPracticeQuote(archive: ArchiveData, q: Quote): boolean {
  return q.categoryIds.some((id) => {
    if (id === PRACTICE_CATEGORY_ID) return true;
    return archive.categories.find((c) => c.id === id)?.name === PRACTICE_CATEGORY_NAME;
  });
}

function toHit(archive: ArchiveData, q: Quote, now: number): QuoteHit {
  const since = Date.parse(q.lastViewedAt ?? q.createdAt);
  return {
    quoteId: q.id,
    text: q.text,
    memo: q.memo ?? null,
    book: archive.books.find((b) => b.id === q.bookId)?.title ?? "알 수 없는 책",
    author: archive.books.find((b) => b.id === q.bookId)?.author ?? null,
    page: q.page ?? null,
    categories: q.categoryIds
      .map((id) => archive.categories.find((c) => c.id === id)?.name)
      .filter((n): n is string => Boolean(n)),
    lastViewedAt: q.lastViewedAt ?? null,
    daysUnseen: Math.max(0, Math.floor((now - since) / DAY)),
    neverViewed: !q.lastViewedAt,
    viewCount: q.viewCount,
    isPracticeQuote: isPracticeQuote(archive, q),
    practiced: Boolean(q.practicedAt),
  };
}

function inCategories(hit: QuoteHit, categoryNames?: string[]): boolean {
  if (!categoryNames || categoryNames.length === 0) return true;
  return hit.categories.some((c) => categoryNames.includes(c));
}

/**
 * 키워드 중 하나라도 본문, 메모, 책 제목, 카테고리 이름에 들어 있으면 결과에 넣는다.
 * 일치한 키워드가 많은 순, 같으면 오래 안 본 순으로 최대 10개.
 * categoryNames를 주면 그 카테고리에 속한 문장만 대상으로 한다 (키워드가 없으면 그 카테고리 전체).
 */
export function searchMyQuotes(
  archive: ArchiveData,
  input: { keywords?: string[]; categoryNames?: string[] },
  now: number = Date.now(),
): SearchResult {
  const keywords = [...new Set((input.keywords ?? []).map((k) => k.trim().toLowerCase()))]
    .filter(Boolean)
    .slice(0, MAX_KEYWORDS);
  const hasCategories = (input.categoryNames ?? []).length > 0;
  if (keywords.length === 0 && !hasCategories) return { count: 0, quotes: [] };

  const scored: { hit: QuoteHit; score: number }[] = [];
  for (const q of archive.quotes) {
    const hit = toHit(archive, q, now);
    if (!inCategories(hit, input.categoryNames)) continue;
    let score = 0;
    if (keywords.length === 0) {
      score = 1;
    } else {
      const haystack = [hit.text, hit.memo ?? "", hit.book, ...hit.categories].join(" ").toLowerCase();
      score = keywords.filter((k) => haystack.includes(k)).length;
    }
    if (score > 0) scored.push({ hit, score });
  }
  scored.sort((a, b) => b.score - a.score || b.hit.daysUnseen - a.hit.daysUnseen);
  const quotes = scored.slice(0, MAX_RESULTS).map((s) => s.hit);
  return { count: quotes.length, quotes };
}

/**
 * minDaysUnseen일 넘게 안 본 문장, 또는 아직 실천하지 않은 "실천" 문장을 오래 안 본 순으로 최대 10개.
 */
export function listStaleQuotes(
  archive: ArchiveData,
  input: { minDaysUnseen?: number; categoryNames?: string[] },
  now: number = Date.now(),
): SearchResult {
  const min = Number.isFinite(input.minDaysUnseen) ? Math.max(0, Number(input.minDaysUnseen)) : 30;
  const hits = archive.quotes
    .map((q) => toHit(archive, q, now))
    .filter((h) => inCategories(h, input.categoryNames))
    .filter((h) => h.daysUnseen >= min || (h.isPracticeQuote && !h.practiced))
    .sort((a, b) => b.daysUnseen - a.daysUnseen)
    .slice(0, MAX_RESULTS);
  return { count: hits.length, quotes: hits };
}
