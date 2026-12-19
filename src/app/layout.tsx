import type { Metadata } from "next";
import { Archivo_Black, Noto_Serif_KR } from "next/font/google";
import { Suspense } from "react";
import Nav, { NavView } from "@/components/Nav";
import SyncManager from "@/components/SyncManager";
import "./globals.css";

// 본문은 명조. 한글 글꼴은 화면에 쓰인 글자 묶음만 받는다
const myeongjo = Noto_Serif_KR({ weight: ["400", "600", "700", "900"], preload: false, variable: "--font-myeongjo" });
const archivo = Archivo_Black({ weight: "400", subsets: ["latin"], variable: "--font-num" });

export const metadata: Metadata = {
  title: "필사 아카이브",
  description: "필사한 문장을 모으고, 필요한 순간에 다시 만나는 개인 문장 아카이브",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${myeongjo.variable} ${archivo.variable} h-full antialiased`}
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
