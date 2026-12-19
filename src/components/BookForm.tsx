"use client";

import { useState } from "react";
import { DUPLICATE_MESSAGE, findSameBook, parsePages, STATUS_LABEL, STATUS_ORDER } from "@/lib/books";
import { addBook, getArchive, updateBook } from "@/lib/store";
import type { Book, ReadingStatus } from "@/lib/types";
import BookFields from "./BookFields";

const input = "w-full border border-black/20 bg-transparent px-3 py-2 dark:border-white/25";

/** 책 하나를 추가하거나(editing 없음) 정보를 고친다(editing). 문장 없이 "읽기 전" 책을 미리 등록할 수 있다. */
export default function BookForm({ editing, onDone }: { editing?: Book; onDone: (bookId?: string) => void }) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [author, setAuthor] = useState(editing?.author ?? "");
  const [genre, setGenre] = useState(editing?.genre ?? "");
  const [coverUrl, setCoverUrl] = useState(editing?.coverUrl ?? "");
  const [totalPages, setTotalPages] = useState(editing?.totalPages ? String(editing.totalPages) : "");
  const [status, setStatus] = useState<ReadingStatus>("before");
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setError("책 제목을 입력해주세요.");
    if (editing) {
      updateBook(editing.id, { title, author, genre, coverUrl, totalPages: parsePages(totalPages) });
      onDone(editing.id);
    } else {
      if (findSameBook(getArchive().books, title, author) && !window.confirm(DUPLICATE_MESSAGE)) return;
      onDone(addBook(title, author, { genre, coverUrl, status, totalPages: parsePages(totalPages) }).id);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 border-y border-black/15 py-6 dark:border-white/20">
      <input className={input} placeholder="책 제목 (필수)" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="책 제목" />
      <input className={input} placeholder="저자 (선택)" value={author} onChange={(e) => setAuthor(e.target.value)} aria-label="저자" />
      <BookFields title={title} genre={genre} onGenre={setGenre} coverUrl={coverUrl} onCover={setCoverUrl} totalPages={totalPages} onTotalPages={setTotalPages} />
      {!editing && (
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">읽기 상태</span>
          <select className={input} value={status} onChange={(e) => setStatus(e.target.value as ReadingStatus)} aria-label="읽기 상태">
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
          </select>
        </label>
      )}
      {error && <p role="alert" className="text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className=" bg-foreground px-4 py-2 text-background">{editing ? "저장" : "책 추가"}</button>
        <button type="button" onClick={() => onDone()} className=" border border-black/20 px-4 py-2 dark:border-white/25">취소</button>
      </div>
    </form>
  );
}
