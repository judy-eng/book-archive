import type { ArchiveData } from "./types";

// 저작권이 끝난 시(윤동주·김소월·한용운)에서 짧게 가져오거나 직접 쓴 문장만 쓴다.
const DAY = 24 * 60 * 60 * 1000;

export function buildSampleArchive(): ArchiveData {
  const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();
  const [feel, practice, reread, fun] = ["default-1", "default-2", "default-3", "default-4"];

  return {
    version: 1,
    categories: [
      { id: "default-1", name: "감정", isDefault: true },
      { id: "default-2", name: "실천", isDefault: true },
      { id: "default-3", name: "다시 읽기", isDefault: true },
      { id: "default-4", name: "재미있는 표현", isDefault: true },
      { id: "default-5", name: "첫 문장", isDefault: true },
      { id: "default-6", name: "먹먹해지는 문장", isDefault: true },
      { id: "default-7", name: "마지막 문장", isDefault: true },
    ],
    categoriesVersion: 2,
    books: [
      { id: "s-book-1", title: "하늘과 바람과 별과 시", author: "윤동주", createdAt: ago(120), genre: "시", status: "done", finishedAt: ago(40) },
      { id: "s-book-2", totalPages: 180, title: "진달래꽃", author: "김소월", createdAt: ago(100), genre: "시", status: "reading" },
      { id: "s-book-3", totalPages: 160, title: "님의 침묵", author: "한용운", createdAt: ago(80), genre: "시", status: "reading" },
      { id: "s-book-4", totalPages: 40, title: "나의 필사 노트 (샘플)", author: "직접 씀", createdAt: ago(60), genre: "에세이", status: "reading" },
      { id: "s-book-5", title: "읽을 책 (샘플)", createdAt: ago(3), genre: "소설", status: "before" },
    ],
    quotes: [
      {
        id: "s-q-1", bookId: "s-book-1", page: 11,
        text: "죽는 날까지 하늘을 우러러 한 점 부끄럼이 없기를",
        memo: "마음이 흔들릴 때 다시 읽고 싶다.",
        categoryIds: [reread, practice], createdAt: ago(110), lastViewedAt: ago(70), viewCount: 3,
      },
      {
        id: "s-q-2", bookId: "s-book-1", page: 11,
        text: "모든 죽어가는 것을 사랑해야지",
        categoryIds: [feel], createdAt: ago(110), lastViewedAt: ago(5), viewCount: 4,
      },
      {
        id: "s-q-3", bookId: "s-book-1", page: 68,
        text: "별 하나에 추억과 별 하나에 사랑과 별 하나에 쓸쓸함과",
        memo: "하나씩 세어 보는 표현이 좋다.",
        categoryIds: [feel, fun], createdAt: ago(90), lastViewedAt: ago(45), viewCount: 2,
      },
      {
        id: "s-q-4", bookId: "s-book-2", page: 24,
        text: "나 보기가 역겨워 가실 때에는 말없이 고이 보내 드리오리다",
        categoryIds: [feel], createdAt: ago(95), lastViewedAt: ago(40), viewCount: 2,
      },
      {
        id: "s-q-5", bookId: "s-book-2", page: 25,
        text: "사뿐히 즈려밟고 가시옵소서",
        categoryIds: [fun], createdAt: ago(95), viewCount: 0,
      },
      {
        id: "s-q-6", bookId: "s-book-3", page: 3,
        text: "아아 님은 갔지마는 나는 님을 보내지 아니하였습니다",
        memo: "이별을 받아들이지 않는 마음.",
        categoryIds: [feel, reread], createdAt: ago(75), lastViewedAt: ago(35), viewCount: 1,
      },
      {
        id: "s-q-7", bookId: "s-book-3", page: 4,
        text: "제 곡조를 못 이기는 사랑의 노래는 님의 침묵을 휩싸고 돕니다",
        categoryIds: [fun, feel], createdAt: ago(75), lastViewedAt: ago(3), viewCount: 5,
      },
      {
        id: "s-q-8", bookId: "s-book-4", page: 1,
        text: "오늘 할 일 하나만 끝내면, 오늘은 잘 보낸 날이다.",
        memo: "작게 시작하기.",
        categoryIds: [practice], createdAt: ago(50), lastViewedAt: ago(50), viewCount: 1,
      },
      {
        id: "s-q-9", bookId: "s-book-4", page: 2,
        text: "지친 날에는 사람 사이의 거리를 조금 넓혀도 괜찮다.",
        memo: "인간관계가 힘들 때 떠올리기.",
        categoryIds: [feel, practice], createdAt: ago(48), lastViewedAt: ago(41), viewCount: 1,
      },
      {
        id: "s-q-10", bookId: "s-book-4", page: 5,
        text: "외로움은 혼자 있다는 뜻이 아니라, 나를 만날 시간이 생겼다는 뜻일 수 있다.",
        categoryIds: [feel, reread], createdAt: ago(30), lastViewedAt: ago(2), viewCount: 3,
      },
      {
        id: "s-q-11", bookId: "s-book-4", page: 7,
        text: "저녁 산책 십 분, 휴대폰은 주머니에.",
        categoryIds: [practice], createdAt: ago(20), viewCount: 0,
      },
      {
        id: "s-q-12", bookId: "s-book-4", page: 9,
        text: "말은 줄이고 안부는 늘리자.",
        categoryIds: [practice, fun], createdAt: ago(10), lastViewedAt: ago(10), viewCount: 1,
        practicedAt: ago(8),
      },
    ],
  };
}
