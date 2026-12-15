"use client";

import { useArchive } from "@/lib/store";
import QuoteCard from "./QuoteCard";

export default function RecentQuotes() {
  const archive = useArchive();
  if (!archive) return <p className="opacity-60">불러오는 중…</p>;
  if (archive.quotes.length === 0) {
    return (
      <p className="opacity-60">
        아직 기록한 문장이 없어요. 첫 문장을 기록하거나, 설정에서 샘플 데이터를 불러와보세요.
      </p>
    );
  }
  const recent = [...archive.quotes]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 10);
  return (
    <ul className="flex flex-col gap-3">
      {recent.map((q) => (
        <QuoteCard key={q.id} quote={q} archive={archive} />
      ))}
    </ul>
  );
}
