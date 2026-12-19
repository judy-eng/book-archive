// 바깥 검색 도구: 카카오 책 검색, YouTube 검색. 서버에서만 쓴다 (키는 환경변수에서 읽는다).
// 오류 메시지에 요청 주소나 키가 들어가지 않게 한다.

export type ExternalItem = { title: string; by: string; url: string; description?: string };
export type ExternalSearchResult = { count: number; items: ExternalItem[] };
export type SearchFn = (query: string) => Promise<ExternalSearchResult>;
type FetchFn = typeof fetch;

const MAX_ITEMS = 5;
const TIMEOUT_MS = 8000;

async function getJson(fetchFn: FetchFn, url: string, headers: Record<string, string>) {
  const res = await fetchFn(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`검색 서비스가 ${res.status} 오류를 돌려줬어요.`);
  return (await res.json()) as unknown;
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** YouTube는 제목에 &amp; &#39; 같은 HTML 코드를 섞어 보낸다 */
export function decodeHtml(text: string): string {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
    }
    return named[code.toLowerCase()] ?? m;
  });
}

/** 카카오 책 검색 (Daum 검색 API, GET /v3/search/book) */
export function makeSearchBooks(apiKey: string, fetchFn: FetchFn = fetch): SearchFn {
  return async (query) => {
    const url = `https://dapi.kakao.com/v3/search/book?${new URLSearchParams({
      query,
      size: String(MAX_ITEMS),
    })}`;
    const data = (await getJson(fetchFn, url, { Authorization: `KakaoAK ${apiKey}` })) as {
      documents?: { title?: unknown; authors?: unknown; url?: unknown; contents?: unknown }[];
    };
    const items: ExternalItem[] = [];
    for (const d of data.documents ?? []) {
      const link = str(d.url);
      if (!link.startsWith("http")) continue;
      const authors = Array.isArray(d.authors) ? d.authors.filter((a) => typeof a === "string") : [];
      const description = str(d.contents).trim().slice(0, 200); // 이유를 구체적으로 쓰게 책 소개를 함께 준다
      items.push({ title: str(d.title), by: authors.join(", "), url: link, ...(description ? { description } : {}) });
    }
    const top = items.slice(0, MAX_ITEMS);
    return { count: top.length, items: top };
  };
}

export type BookCover = { title: string; by: string; thumbnail: string };

/** 책 제목으로 표지 이미지를 찾는다 (카카오 책 검색의 thumbnail). 책 등록 화면에서 쓴다. */
export function makeSearchBookCovers(apiKey: string, fetchFn: FetchFn = fetch) {
  return async (query: string): Promise<BookCover[]> => {
    const url = `https://dapi.kakao.com/v3/search/book?${new URLSearchParams({ query, size: String(MAX_ITEMS) })}`;
    const data = (await getJson(fetchFn, url, { Authorization: `KakaoAK ${apiKey}` })) as {
      documents?: { title?: unknown; authors?: unknown; thumbnail?: unknown }[];
    };
    const out: BookCover[] = [];
    for (const d of data.documents ?? []) {
      const thumbnail = str(d.thumbnail);
      if (!thumbnail.startsWith("https://")) continue; // 표지가 없는 책이나 http 주소는 건너뜀
      const authors = Array.isArray(d.authors) ? d.authors.filter((a) => typeof a === "string") : [];
      out.push({ title: str(d.title), by: authors.join(", "), thumbnail });
    }
    return out.slice(0, MAX_ITEMS);
  };
}

/** YouTube Data API v3 search.list */
export function makeSearchYoutube(apiKey: string, fetchFn: FetchFn = fetch): SearchFn {
  return async (query) => {
    const url = `https://www.googleapis.com/youtube/v3/search?${new URLSearchParams({
      part: "snippet",
      type: "video",
      q: query,
      maxResults: String(MAX_ITEMS),
      key: apiKey,
    })}`;
    const data = (await getJson(fetchFn, url, {})) as {
      items?: { id?: { videoId?: unknown }; snippet?: { title?: unknown; channelTitle?: unknown } }[];
    };
    const items: ExternalItem[] = [];
    for (const it of data.items ?? []) {
      const id = str(it.id?.videoId);
      if (!id) continue;
      items.push({
        title: decodeHtml(str(it.snippet?.title)),
        by: decodeHtml(str(it.snippet?.channelTitle)),
        url: `https://www.youtube.com/watch?v=${id}`,
      });
    }
    const top = items.slice(0, MAX_ITEMS);
    return { count: top.length, items: top };
  };
}
