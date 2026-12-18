import assert from "node:assert/strict";
import { test } from "node:test";
import { cardStyle, dateParts, heroStyle, LAYOUTS, PALETTES } from "../src/lib/todayStyle";

const days = Array.from({ length: 366 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));

test("카드 모양: 같은 날은 항상 같고, 이어지는 날은 배치도 색도 다르다", () => {
  assert.deepEqual(cardStyle("2026-12-18"), cardStyle("2026-12-18"));
  for (let i = 1; i < days.length; i++) {
    const a = cardStyle(days[i - 1]);
    const b = cardStyle(days[i]);
    assert.notEqual(a.layout, b.layout, `${days[i]} 배치가 전날과 같아요`);
    assert.notEqual(a.palette.name, b.palette.name, `${days[i]} 색이 전날과 같아요`);
  }
});

test("카드 모양: 1년 동안 모든 배치와 모든 색이 나온다", () => {
  const seen = days.map(cardStyle);
  assert.equal(new Set(seen.map((s) => s.layout)).size, LAYOUTS.length);
  assert.equal(new Set(seen.map((s) => s.palette.name)).size, PALETTES.length);
  assert.equal(new Set(seen.map((s) => `${s.layout}/${s.palette.name}`)).size, LAYOUTS.length * PALETTES.length);
});

test("홈 글귀: 이어지는 날은 스타일이 다르고, 문구 번호는 0~2", () => {
  for (let i = 1; i < days.length; i++) assert.notEqual(heroStyle(days[i - 1]).style, heroStyle(days[i]).style);
  assert.ok(days.every((d) => [0, 1, 2].includes(heroStyle(d).phraseIndex)));
});

test("날짜 나누기", () => {
  assert.deepEqual(dateParts("2026-01-05"), { year: 2026, month: "JAN", monthNumber: 1, day: 5 });
  assert.equal(dateParts("2026-12-18").month, "DEC");
});
