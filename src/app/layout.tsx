import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "필사 아카이브",
  description: "필사한 문장을 모으고, 필요한 순간에 다시 만나는 개인 문장 아카이브",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
