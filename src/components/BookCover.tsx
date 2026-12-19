// 책 표지. 이미지가 없으면 제목이 적힌 색 블록으로 대신한다.
const COLORS = ["#cfe4ff", "#dff8ea", "#fdf0a8", "#eee5db", "#fde0e7", "#e1ebcc"];

export default function BookCover({ title, coverUrl, className = "" }: { title: string; coverUrl?: string; className?: string }) {
  if (coverUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- 사용자가 고른 외부 주소 또는 올린 사진이라 최적화 대상이 아니다
      <img src={coverUrl} alt={`${title} 표지`} referrerPolicy="no-referrer" loading="lazy" className={`aspect-[2/3] border border-black/10 object-cover ${className}`} />
    );
  }
  const color = COLORS[[...title].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];
  return (
    <div
      role="img"
      aria-label={`${title} (표지 없음)`}
      className={`flex aspect-[2/3] items-center justify-center border border-black/10 p-2 text-center text-xs font-bold leading-snug text-[#111] ${className}`}
      style={{ background: color }}
    >
      <span className="line-clamp-4 break-keep">{title}</span>
    </div>
  );
}
