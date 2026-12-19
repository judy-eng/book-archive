import { Suspense } from "react";
import BookPage from "@/components/BookPage";

export default function ShelfBookPage() {
  return (
    <Suspense fallback={<p className="opacity-60">불러오는 중…</p>}>
      <BookPage />
    </Suspense>
  );
}
