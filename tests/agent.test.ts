// 글벗(에이전트)의 도구, 루프, 서버 검사를 가짜 AI와 가짜 검색 서비스로 검증한다. 실행: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeSearchBooks, makeSearchYoutube, decodeHtml, type SearchFn } from "../src/lib/agent/external";
import { isGrounded, MAX_TOOL_CALLS, runAgent } from "../src/lib/agent/run";
import { listStaleQuotes, searchMyQuotes } from "../src/lib/agent/tools";
import { buildSampleArchive } from "../src/lib/sample";

const archive = buildSampleArchive();
const now = Date.now();
const ids = (r: { quotes: { quoteId: string }[] }) => r.quotes.map((q) => q.quoteId);

type Call = { name: string; args: Record<string, unknown> };
type Turn = { tools: string[]; system: string; hasHistory: boolean };

/** 대본대로 도구를 부르는 가짜 AI. 각 턴에 모델이 본 도구 목록을 기록한다. */
function fakeAi(script: ((turn: Turn) => Call[])[]) {
  const turns: Turn[] = [];
  let i = 0;
  return {
    turns,
    ai: {
      runWithTools: async (o: { system: string; tools: { name: string }[]; history?: readonly unknown[] }) => {
        const t: Turn = { tools: o.tools.map((x) => x.name), system: o.system, hasHistory: Boolean(o.history) };
        turns.push(t);
        const calls = script[Math.min(i++, script.length - 1)](t).map((c, n) => ({ id: `c${i}-${n}`, ...c }));
        return { text: "", toolCalls: calls, history: [...(o.history ?? []), { i }] };
      },
    } as never,
  };
}
const search = (keywords: string[]): Call => ({ name: "search_my_quotes", args: { keywords } });
const answer = (a: Record<string, unknown>): Call => ({ name: "give_answer", args: { summary: "s", myQuotes: [], externalItems: [], ...a } });
const REASON = "말씀하신 상황과 이 구절이 이어져요";
const textOf = (id: string) => archive.quotes.find((q) => q.id === id)!.text;

const bookResult = {
  count: 2,
  items: [
    { title: "별 헤는 밤", by: "윤동주", url: "https://search.daum.net/search?w=bookpage&bookId=1" },
    { title: "진달래꽃", by: "김소월", url: "https://search.daum.net/search?w=bookpage&bookId=2" },
  ],
};
const videoResult = { count: 1, items: [{ title: "로켓 입문", by: "과학채널", url: "https://www.youtube.com/watch?v=abc" }] };
const searchBooks: SearchFn = async () => bookResult;
const searchYoutube: SearchFn = async () => videoResult;

// ---------- 내 문장 도구 ----------
test("search_my_quotes: 키워드, 책 제목, 카테고리 이름으로 찾고 일치가 많은 순으로 돌려준다", () => {
  assert.deepEqual(ids(searchMyQuotes(archive, { keywords: ["외로움", "혼자", "고독"] }, now)), ["s-q-10"]);
  assert.deepEqual(ids(searchMyQuotes(archive, { keywords: ["진달래꽃"] }, now)).sort(), ["s-q-4", "s-q-5"]);
  assert.ok(searchMyQuotes(archive, { keywords: [], categoryNames: ["실천"] }, now).quotes.every((q) => q.categories.includes("실천")));
  assert.equal(searchMyQuotes(archive, { keywords: ["쓸쓸", "사랑", "감정"] }, now).quotes[0].quoteId, "s-q-3");
  assert.equal(searchMyQuotes(archive, { keywords: ["  "] }, now).count, 0);
  const hit = searchMyQuotes(archive, { keywords: ["진달래꽃"] }, now).quotes[0];
  assert.equal(hit.author, "김소월", "취향 근거를 찾을 수 있게 저자도 돌려준다");
});

test("list_stale_quotes: 30일 넘게 안 본 문장이나 실천 안 한 실천 문장만, 오래된 순", () => {
  const r = listStaleQuotes(archive, { minDaysUnseen: 30 }, now);
  for (const h of r.quotes) assert.ok(h.daysUnseen >= 30 || (h.isPracticeQuote && !h.practiced));
  assert.ok(!ids(r).includes("s-q-7"), "3일 전에 본 문장은 제외");
  assert.ok(r.quotes.every((h, i, a) => i === 0 || a[i - 1].daysUnseen >= h.daysUnseen));
});

// ---------- 도구 공개 순서: 내 문장을 항상 먼저 ----------
test("내 문장을 찾기 전에는 책·영상 도구와 give_answer가 모델에게 보이지 않는다", async () => {
  const f = fakeAi([() => [search(["외로움"])], () => [answer({})]]);
  await runAgent({ message: "외로워", archive, ai: f.ai, external: { searchBooks, searchYoutube }, now });
  assert.deepEqual(f.turns[0].tools, ["search_my_quotes", "list_stale_quotes", "ask_user"]);
  assert.deepEqual(f.turns[1].tools, ["search_my_quotes", "list_stale_quotes", "search_books", "search_youtube", "ask_user", "give_answer"]);
});

test("열리지 않은 도구를 억지로 불러도 실행되지 않는다", async () => {
  let executed = 0;
  const spy: SearchFn = async () => { executed++; return bookResult; };
  const f = fakeAi([
    () => [{ name: "search_books", args: { query: "x" } }, answer({})], // 내 문장 검색 전에 책 검색과 답변을 시도
    () => [search(["외로움"])],
    () => [answer({})],
  ]);
  const r = await runAgent({ message: "책 추천해줘", archive, ai: f.ai, external: { searchBooks: spy }, now });
  assert.equal(executed, 0);
  assert.ok(r.trace.some((t) => t.summary.includes("아직 열리지 않은 도구")));
  assert.ok(f.turns.length >= 3, "첫 턴의 give_answer는 받아들여지지 않고 계속 진행");
});

// ---------- 실제 있는 책만 ----------
test("책 제목과 저자는 검색 결과에서 채우고, 검색 결과에 없는 링크는 뺀다", async () => {
  const f = fakeAi([
    () => [search(["쓸쓸", "사랑", "감정"])],
    () => [{ name: "search_books", args: { query: "윤동주 시집" } }],
    () => [answer({
      externalItems: [
        { url: bookResult.items[0].url, reason: REASON, evidence: "별 헤는 밤", basedOnQuoteIds: ["s-q-3"], title: "모델이 지어낸 제목" },
        { url: "https://search.daum.net/search?w=bookpage&bookId=999", reason: "지어낸 책", basedOnQuoteIds: ["s-q-3"] },
      ],
    })],
  ]);
  const r = await runAgent({ message: "책 추천해줘", archive, ai: f.ai, external: { searchBooks }, now });
  assert.equal(r.answer.externalItems.length, 1);
  assert.equal(r.answer.externalItems[0].title, "별 헤는 밤", "모델이 쓴 제목은 무시하고 검색 결과의 제목");
  assert.equal(r.answer.externalItems[0].by, "윤동주");
  assert.equal(r.answer.externalItems[0].type, "book");
  assert.ok(r.trace.some((t) => t.summary.includes("fabricated_link_removed")));
});

test("영상 링크는 책으로 둔갑할 수 없다 (종류는 어느 검색 결과에서 나왔는지로 정한다)", async () => {
  const f = fakeAi([
    () => [search(["x"])],
    () => [{ name: "search_youtube", args: { query: "로켓" } }],
    () => [answer({ externalItems: [{ type: "book", url: videoResult.items[0].url, reason: REASON, evidence: "로켓 입문", basedOnQuoteIds: [] }] })],
  ]);
  const r = await runAgent({ message: "로켓", archive, ai: f.ai, external: { searchYoutube }, now });
  assert.equal(r.answer.externalItems[0].type, "video");
});

// ---------- 일반 추천 표시는 서버가 정한다 ----------
test("근거 문장이 없거나 존재하지 않는 id뿐이면 일반 추천, 근거가 있으면 일반 추천이 아니다", async () => {
  const mk = (basedOnQuoteIds: string[]) =>
    fakeAi([
      () => [search(["쓸쓸", "사랑", "감정"])],
      () => [{ name: "search_books", args: { query: "q" } }],
      () => [answer({ externalItems: [{ url: bookResult.items[0].url, reason: REASON, evidence: "윤동주", basedOnQuoteIds }] })],
    ]);
  const run = (ids: string[]) => runAgent({ message: "m", archive, ai: mk(ids).ai, external: { searchBooks }, now });
  assert.equal((await run([])).answer.externalItems[0].general, true);
  assert.equal((await run(["없는-id"])).answer.externalItems[0].general, true, "가짜 근거는 근거가 아니다");
  const ok = (await run(["s-q-3", "없는-id", "s-q-3"])).answer.externalItems[0];
  assert.equal(ok.general, false);
  assert.deepEqual(ok.basedOn, ["s-q-3"], "존재하는 id만, 중복 없이");
});

// ---------- 영상은 선택 기능 ----------
test("영상 도구는 켠 경우에만 모델에게 보인다", async () => {
  const run = async (external: { searchBooks?: SearchFn; searchYoutube?: SearchFn }) => {
    const f = fakeAi([() => [search(["x"])], () => [answer({})]]);
    await runAgent({ message: "m", archive, ai: f.ai, external, now });
    return f.turns[1];
  };
  const off = await run({ searchBooks });
  assert.ok(off.tools.includes("search_books") && !off.tools.includes("search_youtube"));
  assert.doesNotMatch(off.system, /search_youtube/);
  const on = await run({ searchBooks, searchYoutube });
  assert.ok(on.tools.includes("search_youtube"));
});

// ---------- 그 밖의 루프 동작 ----------
test("없는 문장 id는 화면에 나가지 않고 기록에 남는다", async () => {
  const f = fakeAi([() => [search(["외로움"])], () => [answer({ myQuotes: [{ quoteId: "s-q-10", reason: REASON, evidence: textOf("s-q-10") }, { quoteId: "없는-id", reason: REASON, evidence: "x" }, { quoteId: "s-q-10", reason: REASON, evidence: textOf("s-q-10") }] })]]);
  const r = await runAgent({ message: "외로워", archive, ai: f.ai, now });
  assert.deepEqual(r.answer.myQuotes.map((m) => m.quoteId), ["s-q-10"]);
  assert.ok(r.trace.some((t) => t.summary.includes("invalid_quote_removed")));
  assert.ok(r.trace.some((t) => t.summary === "바깥 검색 안 함"));
});

test("도구는 최대 6번만 실행되고, 그 뒤에는 give_answer만 열린다", async () => {
  const f = fakeAi([
    (t) => (t.tools.length === 1 ? [answer({ summary: "있는 것으로 답해요", myQuotes: [{ quoteId: "s-q-10", reason: REASON, evidence: textOf("s-q-10") }] })] : ["외로움", "b", "c", "d"].map((k) => search([k]))),
  ]);
  const r = await runAgent({ message: "m", archive, ai: f.ai, now });
  assert.equal(r.trace.filter((t) => t.tool === "search_my_quotes" && !t.summary.includes("한도")).length, MAX_TOOL_CALLS);
  assert.deepEqual(f.turns.at(-1)!.tools, ["give_answer"]);
  assert.equal(r.answer.summary, "있는 것으로 답해요");
});

test("모호한 질문은 ask_user로 되묻고 끝난다", async () => {
  const f = fakeAi([() => [{ name: "ask_user", args: { question: "어떤 상황이세요?" } }]]);
  const r = await runAgent({ message: "ㅇ", archive, ai: f.ai, external: { searchBooks }, now });
  assert.equal(r.needsClarification, "어떤 상황이세요?");
  assert.equal(f.turns.length, 1);
});

test("외부 검색이 실패해도 계속 진행하고 기록에 남긴다", async () => {
  const boom: SearchFn = async () => { throw new Error("검색 서비스가 500 오류를 돌려줬어요."); };
  const f = fakeAi([() => [search(["외로움"])], () => [{ name: "search_books", args: { query: "q" } }], () => [answer({ summary: "검색이 안 됐어요", myQuotes: [{ quoteId: "s-q-10", reason: REASON, evidence: textOf("s-q-10") }] })]]);
  const r = await runAgent({ message: "책", archive, ai: f.ai, external: { searchBooks: boom }, now });
  assert.ok(r.trace.some((t) => /책 검색 "q" → 실패/.test(t.summary)));
  assert.equal(r.answer.summary, "검색이 안 됐어요");
});

// ---------- 검색 서비스 연결 ----------
test("카카오 책 검색: 주소, 인증 헤더, 응답 해석", async () => {
  const seen: { url: string; headers: Record<string, string> }[] = [];
  const fakeFetch = (async (url: string, init: { headers: Record<string, string> }) => {
    seen.push({ url, headers: init.headers });
    return new Response(JSON.stringify({ documents: [
      { title: "별 헤는 밤", authors: ["윤동주"], url: "https://search.daum.net/x" },
      { title: "링크 없음", authors: [], url: "" },
    ] }), { status: 200 });
  }) as never;
  const r = await makeSearchBooks("KAKAO-KEY", fakeFetch)("별");
  assert.deepEqual(r.items, [{ title: "별 헤는 밤", by: "윤동주", url: "https://search.daum.net/x" }]);
  assert.equal(seen[0].headers.Authorization, "KakaoAK KAKAO-KEY");
  assert.ok(seen[0].url.startsWith("https://dapi.kakao.com/v3/search/book?"));
});

test("YouTube 검색: 영상만 남기고, 제목의 HTML 코드를 풀고, 오류에 키가 새지 않는다", async () => {
  const fakeFetch = (async () => new Response(JSON.stringify({ items: [
    { id: { videoId: "abc" }, snippet: { title: "Tom &amp; Jerry&#39;s", channelTitle: "채널" } },
    { id: {}, snippet: { title: "채널 결과" } },
  ] }), { status: 200 })) as never;
  const r = await makeSearchYoutube("YT-KEY", fakeFetch)("q");
  assert.deepEqual(r.items, [{ title: "Tom & Jerry's", by: "채널", url: "https://www.youtube.com/watch?v=abc" }]);
  const failFetch = (async () => new Response("no", { status: 403 })) as never;
  await assert.rejects(makeSearchYoutube("SECRET-KEY", failFetch)("q"), (e: Error) => !e.message.includes("SECRET-KEY") && e.message.includes("403"));
  assert.equal(decodeHtml("&#x41; &unknown;"), "A &unknown;");
});

// ---------- 근거 없는 답 금지 ----------
test("근거 구절은 원문에 실제로 있어야 한다", () => {
  assert.ok(isGrounded("혼자 있는, 시간", ["나는 혼자 있는 시간이 좋다"]));
  assert.ok(!isGrounded("혼자 걷는 시간", ["나는 혼자 있는 시간이 좋다"]));
  assert.ok(!isGrounded("나", ["나는 혼자 있는 시간이 좋다"]), "너무 짧은 조각은 근거가 아니다");
  assert.ok(isGrounded("시", ["시"]));
  assert.ok(!isGrounded("", ["아무 글"]));
});

test("지어낸 근거나 빈 이유는 한 번 고치게 하고, 그래도 틀리면 버리고 솔직하게 말한다", async () => {
  const bad = answer({ summary: "딱 맞는 문장이에요", myQuotes: [{ quoteId: "s-q-10", reason: "위로", evidence: "지어낸 구절입니다" }] });
  const f = fakeAi([() => [search(["외로움"])], () => [bad]]);
  const r = await runAgent({ message: "외로워", archive, ai: f.ai, now });
  assert.equal(f.turns.length, 3, "다시 쓸 기회는 한 번");
  assert.equal(r.answer.myQuotes.length, 0);
  assert.doesNotMatch(r.answer.summary, /딱 맞는/);
  assert.ok(r.trace.some((t) => t.summary.includes("ungrounded_removed")));
});

test("찾아보지 않은 문장은 추천할 수 없다", async () => {
  const f = fakeAi([() => [search(["없는말"])], () => [answer({ myQuotes: [{ quoteId: "s-q-10", reason: REASON, evidence: textOf("s-q-10") }] })]]);
  const r = await runAgent({ message: "m", archive, ai: f.ai, now });
  assert.equal(r.answer.myQuotes.length, 0);
});
