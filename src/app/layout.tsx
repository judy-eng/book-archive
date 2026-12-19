import type { Metadata } from "next";
import { Archivo_Black, Noto_Sans_KR } from "next/font/google";
import { Suspense } from "react";
import Nav, { NavView } from "@/components/Nav";
import SyncManager from "@/components/SyncManager";
import "./globals.css";

// 오늘의 문장 카드에 쓰는 글꼴 (필요한 모양만 받는다)
const noto = Noto_Sans_KR({ weight: ["400", "500", "700", "900"], preload: false, variable: "--font-noto" });
const archivo = Archivo_Black({ weight: "400", subsets: ["latin"], variable: "--font-num" });

export const metadata: Metadata = {
  title: "필사 아카이브",
  description: "필사한 문장을 모으고, 필요한 순간에 다시 만나는 개인 문장 아카이브",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${noto.variable} ${archivo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Suspense fallback={<NavView pathname={null} />}>
          <Nav />
        </Suspense>
        <main className="w-full flex-1">{children}</main>
        <SyncManager />
      </body>
    </html>
  );
}
