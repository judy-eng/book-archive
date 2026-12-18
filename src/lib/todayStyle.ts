// 날짜(한국 날짜 "YYYY-MM-DD")마다 오늘의 문장 카드와 홈 글귀의 모양을 바꾼다. 같은 날은 항상 같은 모양.

export const PALETTES = [
  { name: "하늘", bg: "#cfe4ff" },
  { name: "민트", bg: "#dff8ea" },
  { name: "노랑", bg: "#fdf0a8" },
  { name: "베이지", bg: "#eee5db" },
  { name: "분홍", bg: "#fde0e7" },
  { name: "연두", bg: "#e1ebcc" },
] as const;

export const LAYOUTS = ["ledger", "comma", "date", "side"] as const;
export const HERO_STYLES = ["cardboard", "poster", "tear"] as const;

export type CardLayout = (typeof LAYOUTS)[number];
export type HeroStyle = (typeof HERO_STYLES)[number];

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export const dayNumber = (date: string) => Math.floor(Date.parse(date) / 86_400_000);

/** 오늘의 문장 카드: 배치 4가지 × 색 6가지. 이어지는 날은 배치도 색도 반드시 다르다. */
export function cardStyle(date: string): { layout: CardLayout; palette: (typeof PALETTES)[number] } {
  const n = dayNumber(date);
  return {
    layout: LAYOUTS[n % LAYOUTS.length],
    // 7을 곱하고 4일마다 1을 더하면 이어지는 날의 차이가 6으로 나눈 나머지 1 또는 2라서 같은 색이 이어지지 않는다
    palette: PALETTES[(n * 7 + Math.floor(n / 4)) % PALETTES.length],
  };
}

/** 홈 글귀: 스타일 3가지, 스타일마다 문구 3가지 */
export function heroStyle(date: string): { style: HeroStyle; phraseIndex: number } {
  const n = dayNumber(date);
  return { style: HERO_STYLES[n % HERO_STYLES.length], phraseIndex: Math.floor(n / HERO_STYLES.length) % 3 };
}

export function dateParts(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return { year: y, month: MONTHS[m - 1] ?? "", monthNumber: m, day: d };
}
