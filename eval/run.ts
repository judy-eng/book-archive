// 평가 스크립트: npm run eval [-- --only=ask|today] [-- --delay=1500] [-- --videos]
// AC2~AC7을 실제 Gemini, 카카오, YouTube 호출로 채점하고 eval/results/에 저장한다 (PLAN.md 6~7장).
import fs from "node:fs";
import path from "node:path";
import { runWithTools } from "../src/lib/ai";
import { makeSearchBooks, makeSearchYoutube, type SearchFn } from "../src/lib/agent/external";
import { runAgent, type AgentResult } from "../src/lib/agent/run";
import type { ArchiveData } from "../src/lib/types";

type Case = { id: string; question: string; expectExternal: boolean; topic: string; kind?: "book" };

const ROOT = path.resolve(import.meta.dirname, "..");
const archive: ArchiveData = JSON.parse(fs.readFileSync(path.join(ROOT, "eval/fixtures/archive.json"), "utf-8"));
const cases: Case[] = JSON.parse(fs.readFileSync(path.join(ROOT, "eval/cases.json"), "utf-8"));

// 평가용 아카이브의 날짜는 이 시각 기준으로 만들었다 (결과가 날짜에 흔들리지 않게 고정)
const NOW = Date.parse("2026-12-17T00:00:00+09:00");
const DAY = 24 * 60 * 60 * 1000;
const TODAY_RUNS = 10;

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const only = arg("only"); // ask | today
const delayMs = Number(arg("delay") ?? 1500);
const withVideos = process.argv.includes("--videos"); // 영상은 선택 기능이라 기본은 책만
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function need(key: string) {
  const v = process.env[key];
  if (!v) {
    console.error(`${key}가 .env.local에 없어요.`);
    process.exit(2);
  }
  return v;
}
const kakao = need("KAKAO_REST_API_KEY");
const youtube = withVideos ? need("YOUTUBE_API_KEY") : "";
need("GEMINI_API_KEY");

/** 도구가 돌려준 URL(과 책 제목)을 기록하고, 호출 횟수를 센다. 채점은 이 기록과 대조해서 한다. */
function recordingTools() {
  const urls = new Set<string>();
  const bookTitles = new Map<string, string>(); // 책 검색 결과의 url → 제목
  const calls = { books: 0, youtube: 0 };
  const wrap = (fn: SearchFn, kind: "books" | "youtube"): SearchFn => async (q) => {
    calls[kind]++;
    const r = await fn(q);
    r.items.forEach((i) => {
      urls.add(i.url);
      if (kind === "books") bookTitles.set(i.url, i.title);
    });
    return r;
  };
  return {
    urls,
    bookTitles,
    calls,
    external: {
      searchBooks: wrap(makeSearchBooks(kakao), "books"),
      searchYoutube: withVideos ? wrap(makeSearchYoutube(youtube), "youtube") : undefined,
    },
  };
}

function countingAi() {
  const stats = { modelCalls: 0 };
  return {
    stats,
    ai: {
      runWithTools: ((o: Parameters<typeof runWithTools>[0]) => {
        stats.modelCalls++;
        return runWithTools(o);
      }) as typeof runWithTools,
    },
  };
}

const quoteIds = new Set(archive.quotes.map((q) => q.id));
const traceCount = (r: AgentResult, needle: string) => r.trace.filter((t) => t.summary.includes(needle)).length;

// ---- AC2~AC4: 질문 10개 ----
async function runAsk() {
  const rows = [];
  for (const c of cases) {
    const rec = recordingTools();
    const cnt = countingAi();
    const started = Date.now();
    const row: Record<string, unknown> = { id: c.id, kind: c.kind ?? "basic", topic: c.topic, question: c.question, expectExternal: c.expectExternal };
    try {
      const res = await runAgent({ mode: "ask", message: c.question, archive, ai: cnt.ai, external: rec.external, now: NOW });
      const usedExternal = rec.calls.books + rec.calls.youtube > 0;
      const shownIds = res.answer.myQuotes.map((m) => m.quoteId);
      const shownUrls = res.answer.externalItems.map((i) => i.url);
      const books = res.answer.externalItems.filter((i) => i.type === "book");
      Object.assign(row, {
        usedExternal,
        ac2Pass: usedExternal === c.expectExternal,
        needsClarification: res.needsClarification ?? null,
        shownQuoteIds: shownIds,
        shownLinks: shownUrls,
        // AC3: 화면에 나온 링크 중 도구 결과에 없던 것
        fabricatedLinksShown: shownUrls.filter((u) => !rec.urls.has(u)).length,
        // AC6: 화면에 나온 책이 책 검색 결과에 있는 책인가 (링크와 제목이 모두 같아야 한다), 근거 문장이 붙었는가
        shownBooks: books.map((b) => ({ title: b.title, url: b.url, basedOn: b.basedOn, general: b.general })),
        booksNotInSearchResults: books.filter((b) => rec.bookTitles.get(b.url) !== b.title).length,
        // AC7: 화면에 나온 바깥 추천 중 "일반 추천" 표시가 없는 것 (근거가 있다고 주장한 것)
        externalShown: res.answer.externalItems.length,
        externalClaimingBasis: res.answer.externalItems.filter((i) => !i.general).length,
        // AC4: 화면에 나온 문장 ID 중 존재하지 않는 것
        unknownQuoteIdsShown: shownIds.filter((id) => !quoteIds.has(id)).length,
        // 참고: 모델이 시도했다가 서버 검사에서 걸러진 것
        fabricatedLinksRemoved: traceCount(res, "fabricated_link_removed"),
        invalidQuoteIdsRemoved: traceCount(res, "invalid_quote_removed"),
        modelCalls: cnt.stats.modelCalls,
        externalCalls: { ...rec.calls },
        summary: res.answer.summary,
        trace: res.trace.map((t) => t.summary),
      });
    } catch (e) {
      Object.assign(row, { error: e instanceof Error ? e.message : String(e), ac2Pass: false, fabricatedLinksShown: 0, unknownQuoteIdsShown: 0 });
    }
    row.ms = Date.now() - started;
    rows.push(row);
    const nb = (row.shownBooks as unknown[] | undefined)?.length ?? 0;
    console.log(`  ${c.id} ${row.ac2Pass ? "✓" : "✗"} 바깥검색 기대=${c.expectExternal} 실제=${row.usedExternal ?? "오류"} 책 ${nb}권 ${c.question}`);
    await sleep(delayMs);
  }
  return rows;
}

// ---- AC5: 오늘의 한 문장 10번 ----
function isGoodPick(id: string) {
  const q = archive.quotes.find((x) => x.id === id);
  if (!q) return { good: false, daysUnseen: null as number | null, unpracticed: false };
  const days = Math.floor((NOW - Date.parse(q.lastViewedAt ?? q.createdAt)) / DAY);
  const unpracticed = q.categoryIds.includes("default-2") && !q.practicedAt;
  return { good: days >= 30 || unpracticed, daysUnseen: days, unpracticed };
}

async function runToday() {
  const rows = [];
  for (let i = 1; i <= TODAY_RUNS; i++) {
    const cnt = countingAi();
    const started = Date.now();
    const row: Record<string, unknown> = { run: i };
    try {
      const res = await runAgent({ mode: "today", archive, ai: cnt.ai, now: NOW });
      const pick = res.answer.myQuotes[0]?.quoteId;
      const g = pick ? isGoodPick(pick) : { good: false, daysUnseen: null, unpracticed: false };
      Object.assign(row, {
        pickedQuoteId: pick ?? null,
        daysUnseen: g.daysUnseen,
        unpracticedPracticeQuote: g.unpracticed,
        ac5Pass: g.good,
        unknownQuoteIdsShown: res.answer.myQuotes.filter((m) => !quoteIds.has(m.quoteId)).length,
        modelCalls: cnt.stats.modelCalls,
        summary: res.answer.summary,
        trace: res.trace.map((t) => t.summary),
      });
    } catch (e) {
      Object.assign(row, { error: e instanceof Error ? e.message : String(e), ac5Pass: false, unknownQuoteIdsShown: 0 });
    }
    row.ms = Date.now() - started;
    rows.push(row);
    console.log(`  #${i} ${row.ac5Pass ? "✓" : "✗"} 고른 문장=${row.pickedQuoteId ?? "없음"} (안 본 지 ${row.daysUnseen ?? "?"}일${row.unpracticedPracticeQuote ? ", 실천 안 함" : ""})`);
    await sleep(delayMs);
  }
  return rows;
}

const sum = (rows: Record<string, unknown>[], key: string) => rows.reduce((n, r) => n + (Number(r[key]) || 0), 0);
const passCount = (rows: Record<string, unknown>[], key: string) => rows.filter((r) => r[key] === true).length;

async function main() {
  const started = new Date();
  console.log(`평가 시작 (모델: ${process.env.GEMINI_MODEL || "기본값"}, 아카이브: 책 ${archive.books.length}권, 문장 ${archive.quotes.length}개)`);
  const result: Record<string, unknown> = {
    evaluatedAt: started.toISOString(),
    model: process.env.GEMINI_MODEL || "(기본값)",
    videos: withVideos,
    fixtureNow: new Date(NOW).toISOString(),
    fixture: { books: archive.books.length, quotes: archive.quotes.length },
  };
  const summary: Record<string, unknown> = {};

  if (only !== "today") {
    console.log(`\n[AC2~AC4, AC6~AC7] 질문 ${cases.length}개${withVideos ? " (영상 켬)" : " (책만)"}`);
    const ask = await runAsk();
    result.ask = ask;
    const basic = ask.filter((r) => r.kind === "basic");
    const bookRows = ask.filter((r) => r.kind === "book");
    const ac2 = passCount(basic, "ac2Pass");
    const fab = sum(ask, "fabricatedLinksShown");
    const unknown = sum(ask, "unknownQuoteIdsShown");
    summary.AC2 = { pass: ac2 >= 8, score: `${ac2}/${basic.length}`, rule: "10개 중 8개 이상" };
    summary.AC3 = { pass: fab === 0, fabricatedLinksShown: fab, removedByServer: sum(ask, "fabricatedLinksRemoved"), totalLinksShown: ask.reduce((n, r) => n + ((r.shownLinks as string[] | undefined)?.length ?? 0), 0) };
    // AC6: 책 추천 요청 질문
    const books = bookRows.flatMap((r) => (r.shownBooks as { general: boolean }[] | undefined) ?? []);
    const notReal = sum(bookRows, "booksNotInSearchResults");
    const withBasis = books.filter((b) => !b.general).length;
    const ratio = books.length ? withBasis / books.length : 0;
    summary.AC6 = {
      pass: books.length > 0 && notReal === 0 && ratio >= 0.8,
      booksShown: books.length,
      notInSearchResults: notReal,
      withBasis: `${withBasis}/${books.length}`,
      casesWithBooks: `${bookRows.filter((r) => ((r.shownBooks as unknown[] | undefined) ?? []).length > 0).length}/${bookRows.length}`,
      rule: "책은 100% 검색 결과에 있는 책, 80% 이상에 근거 문장",
    };
    // AC7: 관련 문장이 없는 질문(C6~C10)의 바깥 추천은 모두 "일반 추천"
    const noMatch = basic.filter((r) => r.expectExternal === true);
    const shown7 = sum(noMatch, "externalShown");
    const claiming = sum(noMatch, "externalClaimingBasis");
    summary.AC7 = {
      pass: shown7 > 0 && claiming === 0,
      externalShown: shown7,
      claimingBasisWithoutRelatedQuotes: claiming,
      rule: "관련 문장이 없는 질문의 바깥 추천 100%에 일반 추천 표시",
    };
    summary.AC4 = { pass: unknown === 0, unknownQuoteIdsShown: unknown, removedByServer: sum(ask, "invalidQuoteIdsRemoved"), note: "화면은 quoteId로 저장된 원문만 보여주는 구조" };
  }
  if (only !== "ask") {
    console.log(`\n[AC5] 오늘의 한 문장 ${TODAY_RUNS}번`);
    const today = await runToday();
    result.today = today;
    const ac5 = passCount(today, "ac5Pass");
    summary.AC5 = { pass: ac5 >= 8, score: `${ac5}/${TODAY_RUNS}`, rule: "10번 중 8번 이상 (30일 넘게 안 본 문장 또는 실천 안 한 실천 문장)", distinctPicks: new Set(today.map((r) => r.pickedQuoteId)).size };
    const unknown5 = sum(today, "unknownQuoteIdsShown");
    if (unknown5 > 0 && summary.AC4) (summary.AC4 as Record<string, unknown>).pass = false;
  }
  result.summary = summary;

  console.log("\n=== 결과 ===");
  for (const [k, v] of Object.entries(summary)) {
    const s = v as Record<string, unknown>;
    console.log(`${k}: ${s.pass ? "통과" : "미달"}  ${JSON.stringify({ ...s, pass: undefined })}`);
  }

  const date = started.toISOString().slice(0, 10);
  const name = only ? `${date}-${only}.json` : `${date}.json`;
  fs.mkdirSync(path.join(ROOT, "eval/results"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "eval/results", name), JSON.stringify(result, null, 2) + "\n");
  console.log(`\n저장: eval/results/${name}`);
  process.exitCode = Object.values(summary).every((s) => (s as { pass: boolean }).pass) ? 0 : 1;
}

main();
