import HomeSidebar from "./HomeSidebar";

// 홈 화면을 파인더 창처럼 감싼다: 세이지색 배경, 창 막대, 왼쪽 사이드바
export default function HomeWindow({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-3xl p-3 sm:p-8" style={{ background: "var(--panel)" }}>
      <div className="overflow-hidden rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.15)]" style={{ background: "var(--window)" }}>
        <div className="flex items-center gap-2 px-4 py-3" aria-hidden="true">
          <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
          <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
          <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        </div>
        <div className="grid sm:grid-cols-[12rem_1fr]">
          <HomeSidebar />
          <div className="flex min-w-0 flex-col gap-8 px-4 pb-8 pt-2 sm:px-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
