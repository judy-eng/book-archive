// 오늘의 한 문장(AI 없음)의 규칙 검증. 실행: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import raw from "../src/data/default-quotes.json";
import { defaultQuoteProblem, loadDefaultQuotes, type DefaultQuote } from "../src/lib/defaultQuotes";
import { emptyTodayState, kstDate, myQuoteChance, pickToday, type TodayState } from "../src/lib/today";
import type { Quote } from "../src/lib/types";

const quote = (n: number): Quote => ({
  id: `q${n}`, bookId: "b", text: `내 문장 ${n}`, categoryIds: [], createdAt: "2026-01-01T00:00:00Z", viewCount: 0,
}) as Quote;
const mineList = (n: number) => Array.from({ length: n }, (_, i) => quote(i + 1));
const def = (n: number): DefaultQuote => ({ id: `d${n}`, text: `기본 ${n}`, author: "작가", work: "작품", sourceUrl: "https://example.com/x" });
const defList = (n: number) => Array.from({ length: n }, (_, i) => def(i + 1));
const at = (date: string, hhmm = "12:00") => Date.parse(`${date}T${hhmm}:00+09:00`);
const seq = (...v: number[]) => { let i = 0; return () => v[Math.min(i++, v.length - 1)]; };

test("내 문장이 나올 확률: 0개 0%, 1~9개 20%, 10~29개 40%, 30개 이상 60%", () => {
  assert.deepEqual([0, 1, 9, 10, 29, 30, 100].map(myQuoteChance), [0, 0.2, 0.2, 0.4, 0.4, 0.6, 0.6]);
});

test("확률대로 갈린다: 경계값의 난수로 내 문장/기본 문장이 정해진다", () => {
  const pick = (n: number, r: number) =>
    pickToday({ quotes: mineList(n), defaults: defList(5), state: emptyTodayState(), now: at("2026-12-17"), random: seq(r, 0) }).pick!.source;
  assert.equal(pick(0, 0), "default", "0개면 난수가 0이어도 항상 기본");
  assert.equal(pick(5, 0.19), "mine");
  assert.equal(pick(5, 0.2), "default");
  assert.equal(pick(10, 0.39), "mine");
  assert.equal(pick(10, 0.4), "default");
  assert.equal(pick(30, 0.59), "mine");
  assert.equal(pick(30, 0.6), "default");
});

test("실제 난수로 많이 돌리면 비율이 확률에 가깝다 (30개 이상 → 약 60%)", () => {
  let mine = 0;
  const N = 4000;
  for (let i = 0; i < N; i++) {
    if (pickToday({ quotes: mineList(30), defaults: defList(30), state: emptyTodayState(), now: at("2026-12-17") }).pick!.source === "mine") mine++;
  }
  assert.ok(Math.abs(mine / N - 0.6) < 0.04, `내 문장 비율 ${mine / N}`);
});

test("한국 날짜 기준: 자정 직전까지 같은 문장, 자정이 지나면 새로 뽑는다", () => {
  assert.equal(kstDate(Date.parse("2026-12-16T14:59:59Z")), "2026-12-16"); // 한국 23:59:59
  assert.equal(kstDate(Date.parse("2026-12-16T15:00:00Z")), "2026-12-17"); // 한국 00:00:00
  const args = { quotes: mineList(3), defaults: defList(3) };
  const first = pickToday({ ...args, state: emptyTodayState(), now: at("2026-12-17", "00:00"), random: seq(0.9, 0) });
  const later = pickToday({ ...args, state: first.state, now: at("2026-12-17", "23:59"), random: seq(0, 0.99) });
  assert.deepEqual(later.state, first.state, "같은 날에는 상태도 그대로");
  assert.equal(later.pick!.quote.id, first.pick!.quote.id);
  const next = pickToday({ ...args, state: first.state, now: at("2026-12-18", "00:00"), random: seq(0.9, 0) });
  assert.equal(next.state.today!.date, "2026-12-18");
  assert.notEqual(next.pick!.quote.id, first.pick!.quote.id, "어제 나온 문장은 제외");
});

test("최근 30일 안에 나온 문장은 제외하고, 29일 전은 제외 / 30일 전은 다시 나올 수 있다", () => {
  const state = (d: string): TodayState => ({ today: null, shownAt: { "default:d1": d } });
  const run = (d: string) => pickToday({ quotes: [], defaults: defList(2), state: state(d), now: at("2026-12-31"), random: seq(0, 0) }).pick!.quote.id;
  assert.equal(run("2026-12-02"), "d2", "29일 전 → d1 제외");
  assert.equal(run("2026-12-01"), "d1", "30일 전 → d1 다시 가능");
});

test("고른 쪽에 남은 문장이 없으면 반대쪽에서 뽑는다", () => {
  const shown = { "mine:q1": "2026-12-16" };
  const a = pickToday({ quotes: mineList(1), defaults: defList(2), state: { today: null, shownAt: shown }, now: at("2026-12-17"), random: seq(0, 0) });
  assert.equal(a.pick!.source, "default", "내 문장(1개, 방금 나옴)을 고르려 했지만 남은 게 없어 기본으로");
  const shownD = { "default:d1": "2026-12-16", "default:d2": "2026-12-16" };
  const b = pickToday({ quotes: mineList(1), defaults: defList(2), state: { today: null, shownAt: shownD }, now: at("2026-12-17"), random: seq(0.99, 0) });
  assert.equal(b.pick!.source, "mine", "기본을 고르려 했지만 모두 최근이라 내 문장으로");
});

test("둘 다 없으면 가장 오래전에 나온 문장을 고른다", () => {
  const shownAt = { "mine:q1": "2026-12-10", "default:d1": "2026-12-05", "default:d2": "2026-12-12" };
  const r = pickToday({ quotes: mineList(1), defaults: defList(2), state: { today: null, shownAt }, now: at("2026-12-17"), random: seq(0, 0) });
  assert.equal(r.pick!.quote.id, "d1");
  assert.equal(r.state.shownAt["default:d1"], "2026-12-17", "나온 날짜가 오늘로 갱신된다");
});

test("뽑을 문장이 하나도 없으면 null이고 상태는 그대로", () => {
  const s = emptyTodayState();
  const r = pickToday({ quotes: [], defaults: [], state: s, now: at("2026-12-17") });
  assert.equal(r.pick, null);
  assert.equal(r.state, s);
});

test("기본 문장이 비어 있어도 내 문장만으로 항상 뽑힌다", () => {
  for (const r of [0, 0.5, 0.99]) {
    const p = pickToday({ quotes: mineList(3), defaults: [], state: emptyTodayState(), now: at("2026-12-17"), random: seq(r, 0) });
    assert.equal(p.pick!.source, "mine");
  }
});

test("오늘 뽑은 내 문장을 삭제하면 같은 날 다시 뽑고, 삭제된 문장은 다시 안 나온다", () => {
  const first = pickToday({ quotes: mineList(3), defaults: defList(1), state: emptyTodayState(), now: at("2026-12-17"), random: seq(0, 0) });
  assert.equal(first.pick!.quote.id, "q1");
  const left = mineList(3).filter((q) => q.id !== "q1");
  const again = pickToday({ quotes: left, defaults: defList(1), state: first.state, now: at("2026-12-17", "18:00"), random: seq(0, 0) });
  assert.equal(again.pick!.quote.id, "q2");
  assert.ok(!("mine:q1" in again.state.shownAt), "없는 문장의 기록은 정리된다");
});

test("기본 문장 파일: 잘못된 항목은 건너뛰고, 실제 파일은 모두 올바르다", () => {
  const ok = def(1);
  const loaded = loadDefaultQuotes([ok, { ...ok }, { ...ok, id: "x", text: " " }, { ...ok, id: "y", sourceUrl: "http://a.com" },
    { ...ok, id: "z", sourceUrl: "아무말" }, { ...ok, id: "w", text: "가".repeat(301) }, null, "str", { ...ok, id: "v", author: "" }]);
  assert.deepEqual(loaded.map((q) => q.id), ["d1"], "id 중복, 빈 칸, http, 이상한 주소, 301자, 객체 아님 모두 제외");
  assert.deepEqual(loadDefaultQuotes("배열이 아님"), []);
  // 실제 파일: 채우다가 실수하면 여기서 어느 항목이 왜 문제인지 알려준다
  assert.ok(Array.isArray(raw), "default-quotes.json은 배열이어야 해요");
  const ids = new Set<string>();
  (raw as unknown[]).forEach((item, i) => {
    assert.equal(defaultQuoteProblem(item), null, `${i + 1}번째 항목: ${defaultQuoteProblem(item)}`);
    const id = (item as { id: string }).id;
    assert.ok(!ids.has(id), `${i + 1}번째 항목: id "${id}"가 겹쳐요`);
    ids.add(id);
  });
});
