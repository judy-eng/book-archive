import HomeSidebar from "./HomeSidebar";

// 홈 화면: 여백 없이 화면을 꽉 채우는 파인더 느낌 레이아웃 (왼쪽 사이드바 + 본문)
export default function HomeWindow({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-[calc(100vh-3.5rem)] bg-background sm:grid-cols-[12rem_1fr]">
      <HomeSidebar />
      <div className="flex min-w-0 flex-col gap-8 px-4 py-6 sm:px-8">{children}</div>
    </div>
  );
}
