import type { CSSProperties } from "react";
import { cardStyle, dateParts, type CardLayout } from "@/lib/todayStyle";

// 오늘의 문장을 일력(줄 노트) 모양으로 보여준다. 배치 4가지와 색 6가지가 날짜마다 바뀐다.
const ROW = 40; // 줄 간격(px). 글자의 줄 높이와 같아야 글이 줄 위에 앉는다
const INK = "#111";
const RULE = "rgba(17,17,17,0.55)";

const ruled = (rows: number): CSSProperties => ({
  minHeight: rows * ROW,
  borderTop: `1px solid ${RULE}`,
  backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${ROW - 1}px, ${RULE} ${ROW - 1}px, ${RULE} ${ROW}px)`,
  lineHeight: `${ROW}px`,
});

function Footer({ source, author, third }: { source: string; author?: string; third?: string }) {
  return (
    <div className="flex items-end justify-between gap-4 pt-3 text-[13px] font-bold leading-snug">
      <p className="min-w-0 flex-1">{source}</p>
      {third && <p className="hidden min-w-0 flex-1 text-center sm:block">{third}</p>}
      {author && <p className="min-w-0 flex-1 text-right">{author}</p>}
    </div>
  );
}

function Comma() {
  // 큰 따옴표/쉼표 모양의 검은 도형 (직접 그린 것)
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className="mx-auto h-28 w-28" fill={INK}>
      <polygon points="0,4 100,4 100,44 50,96 10,96 56,44 0,44" />
    </svg>
  );
}

export default function CalendarCard({
  date,
  text,
  source,
  author,
  layout: forced,
  bg: forcedBg,
}: {
  date: string; // 한국 날짜 "YYYY-MM-DD"
  text: string;
  source: string; // 책/작품 제목
  author?: string;
  layout?: CardLayout; // 미리보기용
  bg?: string;
}) {
  const style = cardStyle(date);
  const layout = forced ?? style.layout;
  const bg = forcedBg ?? style.palette.bg;
  const { year, month, day } = dateParts(date);
  const num = "font-[family-name:var(--font-num)] leading-none";
  const lines = "font-bold text-[15px] break-keep [text-wrap:balance] whitespace-pre-wrap";

  return (
    <figure
      data-layout={layout}
      data-palette={style.palette.name}
      className="font-[family-name:var(--font-noto)] shadow-[0_6px_18px_rgba(0,0,0,0.18)]"
      style={{ background: bg, color: INK }}
    >
      {layout === "ledger" && (
        <div className="grid grid-cols-[3rem_1fr]">
          <div className="flex flex-col items-center justify-between py-4" style={{ borderRight: `1px solid ${RULE}` }}>
            <span className={`${num} text-sm [writing-mode:vertical-rl]`}>{year}</span>
            <span className="text-xs font-black [writing-mode:vertical-rl]">필사 아카이브</span>
          </div>
          <div className="min-w-0">
            <div className="flex items-end justify-end gap-2 px-4 pb-3 pt-5">
              <span className={`${num} text-sm`}>{month}</span>
              <span className={`${num} text-6xl`}>{day}</span>
            </div>
            <blockquote className={`${lines} px-4`} style={ruled(7)}>{text}</blockquote>
            <div className="px-4 pb-4"><Footer source={source} author={author} /></div>
          </div>
        </div>
      )}

      {layout === "comma" && (
        <div className="px-6 pb-5 pt-6 sm:px-10">
          <div className="mb-8 flex items-start justify-between">
            <span className={`${num} text-sm [writing-mode:vertical-rl] rotate-180`}>{month}</span>
            <span className={`${num} text-sm`}>{String(day).padStart(2, "0")}</span>
            <span className={`${num} text-sm [writing-mode:vertical-rl]`}>{year}</span>
          </div>
          <Comma />
          <blockquote className={`${lines} mt-8 text-center`} style={ruled(7)}>{text}</blockquote>
          <Footer source={source} author={author} />
        </div>
      )}

      {layout === "date" && (
        <div>
          <div className="px-6 pb-5 pt-6 text-center sm:px-10">
            <p className={`${num} text-sm`}>{month}</p>
            <p className={`${num} mt-1 text-7xl`}>{day}</p>
          </div>
          <blockquote className={`${lines} mx-6 text-center sm:mx-10`} style={ruled(7)}>{text}</blockquote>
          <div className="px-6 pb-4 sm:px-10"><Footer source={source} author={author} /></div>
          <p className="bg-black py-3 text-center text-sm font-bold text-white">
            필사 아카이브 <span className={num}>{year}</span>
          </p>
        </div>
      )}

      {layout === "side" && (
        <div className="relative px-6 pb-6 pt-8 sm:px-10">
          <span className={`${num} absolute left-5 top-10 text-sm [writing-mode:vertical-rl]`}>{year}</span>
          <div className="mb-6 flex items-end justify-end gap-2" style={{ borderLeft: `1px solid ${RULE}`, paddingLeft: "1rem", minHeight: "6rem" }}>
            <span className={`${num} text-sm`}>{month}</span>
            <span className={`${num} text-6xl`}>{day}</span>
          </div>
          <blockquote className={`${lines} text-center`} style={ruled(8)}>{text}</blockquote>
          <Footer source={source} author={author} />
        </div>
      )}
    </figure>
  );
}
