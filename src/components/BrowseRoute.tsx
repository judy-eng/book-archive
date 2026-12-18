"use client";

import { useSearchParams } from "next/navigation";
import Browse from "./Browse";

// /browse?category=<id> 또는 /browse?book=<id> 로 들어오면 그 항목이 열린 채로 시작한다.
// 주소가 바뀌면 key가 바뀌어서 새로 시작한다 (페이지 상태가 보존되기 때문).
export default function BrowseRoute() {
  const params = useSearchParams();
  const category = params.get("category") ?? undefined;
  const book = params.get("book") ?? undefined;
  return <Browse key={`${category ?? ""}|${book ?? ""}`} initialCategory={category} initialBook={book} />;
}
