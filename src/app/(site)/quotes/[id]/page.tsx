import { Suspense } from "react";
import QuoteDetail from "@/components/QuoteDetail";

export default function QuotePage() {
  return (
    <Suspense fallback={<p className="opacity-60">불러오는 중…</p>}>
      <QuoteDetail />
    </Suspense>
  );
}
