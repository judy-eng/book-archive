// 오늘의 한 문장: AI 없이 규칙으로 고른다. 화면과 저장소에서 떼어낸 순수 함수라 테스트하기 쉽다.
import type { DefaultQuote } from "./defaultQuotes";
import type { Quote } from "./types";

export const RECENT_DAYS = 30;

/** "mine:<문장id>" 또는 "default:<기본문장id>" */
export type PickKey = `mine:${string}` | `default:${string}`;

export type TodayState = {
  today: { date: string; key: PickKey } | null; // 한국 날짜 하루 동안 고정
  shownAt: Record<string, string>; // 문장별로 마지막에 나온 한국 날짜
};

export const emptyTodayState = (): TodayState => ({ today: null, shownAt: {} });

/** 한국 시간(UTC+9) 기준 날짜 "YYYY-MM-DD" */
export function kstDate(now: number): string {
  return new Date(now + 9 * 3600_000).toISOString().slice(0, 10);
}

const dayDiff = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 86_400_000);

/** 내 문장이 나올 확률: 0개 0%, 1~9개 20%, 10~29개 40%, 30개 이상 60% */
export function myQuoteChance(count: number): number {
  if (count <= 0) return 0;
  if (count < 10) return 0.2;
  if (count < 30) return 0.4;
  return 0.6;
}

export type Picked =
  | { source: "mine"; quote: Quote }
  | { source: "default"; quote: DefaultQuote };

/** 저장된 키를 지금 있는 문장으로 바꾼다. 삭제됐거나 파일에서 빠졌으면 null. */
export function resolveKey(key: PickKey, quotes: Quote[], defaults: DefaultQuote[]): Picked | null {
  const id = key.slice(key.indexOf(":") + 1);
  if (key.startsWith("mine:")) {
    const quote = quotes.find((q) => q.id === id);
    return quote ? { source: "mine", quote } : null;
  }
  const quote = defaults.find((q) => q.id === id);
  return quote ? { source: "default", quote } : null;
}

/**
 * 오늘의 문장을 정한다. 이미 오늘 뽑아 둔 것이 있고 아직 존재하면 그대로 돌려준다(하루 고정).
 * random은 0 이상 1 미만의 수를 돌려주는 함수 (테스트에서 바꿔 끼운다).
 * 뽑을 문장이 하나도 없으면 state를 그대로 두고 pick은 null.
 */
export function pickToday(opts: {
  quotes: Quote[];
  defaults: DefaultQuote[];
  state: TodayState;
  now: number;
  random?: () => number;
}): { state: TodayState; pick: Picked | null } {
  const { quotes, defaults, state } = opts;
  const random = opts.random ?? Math.random;
  const date = kstDate(opts.now);

  if (state.today?.date === date) {
    const kept = resolveKey(state.today.key, quotes, defaults);
    if (kept) return { state, pick: kept };
  }

  const mine: PickKey[] = quotes.map((q) => `mine:${q.id}` as const);
  const base: PickKey[] = defaults.map((q) => `default:${q.id}` as const);
  const pool = [...mine, ...base];
  if (pool.length === 0) return { state, pick: null };

  // 최근 30일 안(오늘 포함 30일: 오늘 기준 29일 전까지)에 나온 문장은 제외한다.
  // 오늘 이미 뽑았다가 삭제돼서 다시 뽑는 경우, 오늘 날짜로 기록된 그 문장도 제외된다.
  const isRecent = (k: PickKey) => {
    const seen = state.shownAt[k];
    return seen !== undefined && dayDiff(date, seen) < RECENT_DAYS;
  };
  const fresh = (keys: PickKey[]) => keys.filter((k) => !isRecent(k));

  const wantMine = random() < myQuoteChance(quotes.length);
  const [first, second] = wantMine ? [mine, base] : [base, mine];
  let candidates = fresh(first);
  if (candidates.length === 0) candidates = fresh(second);
  if (candidates.length === 0) {
    // 모든 문장이 최근에 나왔다 → 가장 오래전에 나온 것 (같은 날이면 그중 무작위)
    const oldest = pool.reduce((m, k) => (state.shownAt[k]! < m ? state.shownAt[k]! : m), state.shownAt[pool[0]]!);
    candidates = pool.filter((k) => state.shownAt[k] === oldest);
  }

  const key = candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))];
  // 지금 있는 문장의 기록만 남겨서 저장 크기가 무한히 늘지 않게 한다
  const poolSet = new Set<string>(pool);
  const shownAt = Object.fromEntries(Object.entries(state.shownAt).filter(([k]) => poolSet.has(k)));
  shownAt[key] = date;
  return { state: { today: { date, key }, shownAt }, pick: resolveKey(key, quotes, defaults) };
}
