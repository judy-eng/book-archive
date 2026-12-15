// 기본 문장 파일(src/data/default-quotes.json)을 읽고 검사한다.
import raw from "../data/default-quotes.json";

export type DefaultQuote = {
  id: string;
  text: string;
  author: string;
  work: string;
  sourceUrl: string;
};

export const MAX_DEFAULT_TEXT = 300;

/** 항목 하나가 올바른지 알려준다. 올바르면 null, 아니면 이유. */
export function defaultQuoteProblem(v: unknown): string | null {
  if (typeof v !== "object" || v === null) return "객체가 아니에요";
  const o = v as Record<string, unknown>;
  for (const k of ["id", "text", "author", "work", "sourceUrl"]) {
    if (typeof o[k] !== "string" || !(o[k] as string).trim()) return `${k}가 비어 있어요`;
  }
  if ((o.text as string).length > MAX_DEFAULT_TEXT) return `text가 ${MAX_DEFAULT_TEXT}자를 넘어요`;
  try {
    if (new URL(o.sourceUrl as string).protocol !== "https:") return "sourceUrl은 https여야 해요";
  } catch {
    return "sourceUrl이 올바른 주소가 아니에요";
  }
  return null;
}

/** 올바른 항목만 남긴다 (잘못된 항목, 겹치는 id는 건너뜀) */
export function loadDefaultQuotes(data: unknown): DefaultQuote[] {
  if (!Array.isArray(data)) return [];
  const seen = new Set<string>();
  const out: DefaultQuote[] = [];
  for (const item of data) {
    if (defaultQuoteProblem(item) !== null) continue;
    const q = item as DefaultQuote;
    if (seen.has(q.id)) continue;
    seen.add(q.id);
    out.push({ id: q.id, text: q.text.trim(), author: q.author.trim(), work: q.work.trim(), sourceUrl: q.sourceUrl.trim() });
  }
  return out;
}

export const DEFAULT_QUOTES: DefaultQuote[] = loadDefaultQuotes(raw);
