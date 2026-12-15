/** text 안에서 terms와 일치하는 부분을 형광펜처럼 표시한다 (대소문자 무시) */
export default function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (terms.length === 0) return <>{text}</>;
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // 괄호로 감싸면 split 결과의 홀수 번째 조각이 일치한 부분이 된다
  const parts = text.split(new RegExp(`(${escaped.join("|")})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded-sm bg-yellow-200 px-0.5 text-black">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}
