"use client";

import Link from "next/link";
import { useArchive } from "@/lib/store";
import { heroStyle, type HeroStyle } from "@/lib/todayStyle";
import { useKstToday } from "@/lib/todayStore";

// 홈 위쪽의 짧은 글귀. 손글씨 골판지, 파란 포스터, 절취선 전단지 3가지 스타일이 날짜마다 돌아간다.
const PHRASES: Record<HeroStyle, string[][]> = {
  cardboard: [["오늘도 한 줄", "천천히 적어요"], ["마음에 남은 문장", "놓치지 말고"], ["느려도 괜찮아", "필사는 그런 거야"]],
  poster: [["문장이 쌓이면", "마음이 단단해지는 법"], ["읽는 것에서", "적는 것으로"], ["오래 남는 건", "손으로 쓴 문장"]],
  tear: [["오늘 어떤", "문장을 만날까?"], ["마음에 남은", "문장 하나"], ["다시 읽고", "싶은 문장"]],
};

export default function PhraseHero() {
  const date = useKstToday();
  // 서버에서 미리 그린 화면과 날짜가 달라질 수 있어서, 브라우저에서 날짜가 정해진 뒤에 그린다
  if (!date) return <div aria-hidden="true" className="h-56" />;

  const { style, phraseIndex } = heroStyle(date);
  const [a, b] = PHRASES[style][phraseIndex];

  if (style === "cardboard") {
    return (
      <div aria-label={`${a} ${b}`} data-hero={style} className="py-2">
        <div
          className="flex h-52 -rotate-1 flex-col items-center justify-center gap-1 px-6 text-center font-[family-name:var(--font-hand)] font-bold text-[#39405a]"
          style={{
            background:
              "radial-gradient(circle at 20% 25%, rgba(255,255,255,.28), transparent 45%), radial-gradient(circle at 80% 80%, rgba(120,80,30,.18), transparent 50%), linear-gradient(135deg,#dcc298,#cdac7b)",
            clipPath:
              "polygon(1% 5%, 9% 1%, 22% 4%, 41% 0, 63% 3%, 82% 0, 99% 6%, 100% 30%, 98.5% 58%, 100% 88%, 97% 99%, 74% 96%, 52% 100%, 28% 97%, 8% 100%, 0 92%, 1.5% 62%, 0 34%)",
            fontSize: "clamp(2rem, 7vw, 3.1rem)",
            lineHeight: 1.25,
          }}
        >
          <span className="-rotate-2">{a}</span>
          <span className="rotate-1">{b}</span>
        </div>
      </div>
    );
  }

  if (style === "poster") {
    return (
      <div aria-label={`${a} ${b}`} data-hero={style} className="rounded-lg bg-[#e8e3d9] p-5 sm:p-7">
        <div className="rotate-[0.8deg] bg-white px-5 py-6 shadow-[0_2px_8px_rgba(0,0,0,0.15)] sm:px-8">
          <p
            className="font-[family-name:var(--font-poster)] break-keep leading-[1.15] text-[#1f5c9e]"
            style={{ fontSize: "clamp(1.35rem, 5vw, 2.2rem)", textShadow: "3px 3px 0 #b7c6dd" }}
          >
            <span className="block">{a}</span>
            <span className="block text-[1.15em]">{b}</span>
          </p>
        </div>
      </div>
    );
  }

  return <TearOff a={a} b={b} date={date} />;
}

function TearOff({ a, b, date }: { a: string; b: string; date: string }) {
  const archive = useArchive();
  const strips = (archive?.categories ?? []).slice(0, 8);
  return (
    <div data-hero="tear" aria-label={`${a} ${b}`} className="rounded-lg bg-[#dfe3e6] p-5 sm:p-6">
      <div className="relative mx-auto max-w-sm bg-[#fbfbfb] font-[family-name:var(--font-noto)] text-[#1b1b1b] shadow-[0_2px_8px_rgba(0,0,0,0.18)]">
        <span aria-hidden="true" className="absolute -left-3 top-[22%] h-6 w-10 bg-[#2f8f55]" />
        <span aria-hidden="true" className="absolute -right-3 top-[22%] h-6 w-10 bg-[#2f8f55]" />
        <div className="px-6 pb-5 pt-6">
          <p className="text-right text-[11px] opacity-70">{date.replaceAll("-", ".")}. 서울</p>
          <p className="mt-1 text-[1.9rem] font-light leading-tight [font-family:var(--font-noto)]">
            {a}
            <br />
            {b}
          </p>
          <p className="mt-3 text-sm opacity-80">- 필사 아카이브</p>
        </div>
        <div className="flex items-start justify-center gap-0 px-2 pt-1" aria-label="카테고리 절취선">
          {strips.map((c) => (
            <Link
              key={c.id}
              href={`/browse?category=${encodeURIComponent(c.id)}`}
              className="h-28 w-8 overflow-hidden text-ellipsis whitespace-nowrap border-x border-dashed border-black/40 py-2 text-center text-[11px] [writing-mode:vertical-rl] hover:bg-black/5"
            >
              {c.name}
            </Link>
          ))}
        </div>
        <p className="px-2 pb-1 text-right text-xs opacity-60">✂ 절취선</p>
      </div>
    </div>
  );
}
