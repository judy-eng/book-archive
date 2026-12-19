"use client";

import { useSearchParams } from "next/navigation";
import Browse from "./Browse";

// /browse (폴더 목록), /browse?category=<id> (폴더 안), /browse?tab=book (책별)
export default function BrowseRoute() {
  const params = useSearchParams();
  const tab = params.get("tab") === "book" ? "book" : "category";
  return <Browse tab={tab} categoryId={params.get("category") ?? undefined} />;
}
