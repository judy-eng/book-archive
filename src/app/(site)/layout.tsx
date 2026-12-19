// 홈을 뺀 페이지들: 가운데 정렬된 읽기 좋은 폭
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-3xl px-6 py-12 sm:py-16">{children}</div>;
}
