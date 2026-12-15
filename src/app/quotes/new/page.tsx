import { Suspense } from "react";
import NewQuoteForm from "@/components/NewQuoteForm";

export default function NewQuotePage() {
  return (
    <>
      <h1 className="mb-5 text-xl font-semibold">문장 기록</h1>
      <Suspense fallback={<p className="opacity-60">불러오는 중…</p>}>
        <NewQuoteForm />
      </Suspense>
    </>
  );
}
