import type { Metadata } from "next";
import { Archivo_Black, Black_Han_Sans, Gaegu, Noto_Sans_KR } from "next/font/google";
import { Suspense } from "react";
import Nav, { NavView } from "@/components/Nav";
import "./globals.css";

// 오늘의 문장 카드와 홈 글귀에 쓰는 글꼴 (필요한 모양만 받는다)
const noto = Noto_Sans_KR({ weight: ["400", "500", "700", "900"], preload: false, variable: "--font-noto" });
const blackHan = Black_Han_Sans({ weight: "400", preload: false, variable: "--font-poster" });
const gaegu = Gaegu({ weight: ["400", "700"], preload: false, variable: "--font-hand" });
const archivo = Archivo_Black({ weight: "400", subsets: ["latin"], variable: "--font-num" });

export const metadata: Metadata = {
  title: "필사 아카이브",
  description: "필사한 문장을 모으고, 필요한 순간에 다시 만나는 개인 문장 아카이브",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${noto.variable} ${blackHan.variable} ${gaegu.variable} ${archivo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Suspense fallback={<NavView pathname={null} />}>
          <Nav />
        </Suspense>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
