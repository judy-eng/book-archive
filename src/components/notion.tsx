import Link from "next/link";

// 홈의 노션 느낌 요소: 구역 머리글, 접기 목록, 작은 아이콘

export function SectionHeader({ caption, title, emoji, href }: { caption: string; title: string; emoji: string; href: string }) {
  return (
    <header className="mb-2">
      <p className="flex items-center justify-between border-b border-black/10 pb-2 text-sm opacity-70 dark:border-white/15">
        <span>{caption}</span>
        <Link href={href} className="hover:underline">전체 보기 →</Link>
      </p>
      <h2 className="mt-3 flex items-center gap-2 text-xl font-bold">
        <span aria-hidden="true">{emoji}</span>
        {title}
      </h2>
    </header>
  );
}

export function Toggle({ label, open = true, children }: { label: React.ReactNode; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group py-2">
      <summary className="flex cursor-pointer list-none items-center gap-2 py-1 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="inline-block text-[0.65rem] transition-transform group-open:rotate-90">▶</span>
        {label}
      </summary>
      <div className="mt-2">{children}</div>
    </details>
  );
}

export function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-[3px] shrink-0 opacity-60">
      <path d={d} />
    </svg>
  );
}

export const PageIcon = () => <Icon d="M7 3h9l4 4v13H7ZM4 7v14h12M11 9h5M11 13h5" />;
