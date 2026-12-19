import { Suspense } from "react";
import BrowseRoute from "@/components/BrowseRoute";

export default function BrowsePage() {
  return (
    <>
      <h1 className="mb-5 text-xl font-semibold">모아보기</h1>
      <Suspense fallback={<p className="opacity-60">불러오는 중…</p>}>
        <BrowseRoute />
      </Suspense>
    </>
  );
}
