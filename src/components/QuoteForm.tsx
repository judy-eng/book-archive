"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { booksToShow, DUPLICATE_MESSAGE, findSameBook, parsePages } from "@/lib/books";
import { addBook, addCategory, addQuote, updateQuote, useArchive } from "@/lib/store";
import type { Quote } from "@/lib/types";
import BookFields from "./BookFields";
import PhotoToText from "./PhotoToText";
import VoiceToText from "./VoiceToText";

export const NEW_BOOK = "__new__";

/** 기록 화면을 미리 채우는 값 (예: 오늘의 새 문장에서 "필사하기") */
export type Prefill = { text: string; bookId: string; newTitle: string; newAuthor: string; memo: string };
const input =
  "w-full border border-black/20 bg-transparent px-3 py-2 dark:border-white/25";

export default function QuoteForm({
  editing,
  onDone,
  prefill,
  lockBookId,
  afterSave,
}: {
  editing?: Quote;
  onDone?: () => void;
  prefill?: Prefill;
  lockBookId?: string; // 이 책으로 고정한다 (책 페이지에서 쓸 때)
  afterSave?: () => void; // 저장한 뒤 홈으로 가지 않고 이 함수를 부른다
}) {
  const router = useRouter();
  const archive = useArchive();

  const [bookChoice, setBookChoice] = useState(editing?.bookId ?? prefill?.bookId ?? "");
  const [newTitle, setNewTitle] = useState(prefill?.newTitle ?? "");
  const [newAuthor, setNewAuthor] = useState(prefill?.newAuthor ?? "");
  const [page, setPage] = useState(editing?.page ? String(editing.page) : "");
  const [text, setText] = useState(editing?.text ?? prefill?.text ?? "");
  const [memo, setMemo] = useState(editing?.memo ?? prefill?.memo ?? "");
  const [selected, setSelected] = useState<string[]>(editing?.categoryIds ?? []);
  const [newCategory, setNewCategory] = useState("");
  const [error, setError] = useState("");
  const [showAllBooks, setShowAllBooks] = useState(false);
  const [genre, setGenre] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [totalPages, setTotalPages] = useState("");

  if (!archive) return <p className="opacity-60">불러오는 중…</p>;

  // 책이 하나도 없으면 바로 새 책 등록 칸을 보여준다
  const choice = lockBookId ?? (archive.books.length === 0 ? NEW_BOOK : bookChoice);

  const shownBooks = booksToShow(archive.books, choice, showAllBooks);
  const hiddenBooks = archive.books.length - shownBooks.length;

  function chooseBook(value: string) {
    setBookChoice(value);
    // 새 기록에서 "새 책 등록"을 고르면 이전에 쓰던 내용을 비운다 (기록 수정 중에는 그대로 둔다)
    if (value === NEW_BOOK && !editing) {
      setNewTitle("");
      setNewAuthor("");
      setGenre("");
      setCoverUrl("");
      setTotalPages("");
      setPage("");
      setText("");
      setMemo("");
      setError("");
    }
  }

  function toggle(id: string) {
    setSelected((cur) => (cur.includes(id) ? cur.filter((c) => c !== id) : [...cur, id]));
  }

  function handleAddCategory() {
    if (!newCategory.trim()) return;
    const category = addCategory(newCategory);
    setSelected((cur) => (cur.includes(category.id) ? cur : [...cur, category.id]));
    setNewCategory("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!choice) return setError("책을 선택해주세요.");
    if (choice === NEW_BOOK && !newTitle.trim()) return setError("새 책의 제목을 입력해주세요.");
    if (!text.trim()) return setError("필사한 문장을 입력해주세요.");
    if (selected.length === 0) return setError("카테고리를 하나 이상 선택해주세요.");
    const pageNumber = page.trim() === "" ? undefined : Number(page);
    if (pageNumber !== undefined && (!Number.isInteger(pageNumber) || pageNumber < 1)) {
      return setError("페이지는 1 이상의 숫자로 입력해주세요.");
    }

    const same = choice === NEW_BOOK ? findSameBook(archive!.books, newTitle, newAuthor) : undefined;
    if (same && !window.confirm(DUPLICATE_MESSAGE)) {
      // 재등록하지 않으면 있던 책을 골라 두고, 쓴 문장은 그대로 둔다
      setBookChoice(same.id);
      return setError("책장에 있던 책을 선택했어요. 저장을 한 번 더 눌러주세요.");
    }

    const bookId = choice === NEW_BOOK ? addBook(newTitle, newAuthor, { genre, coverUrl, totalPages: parsePages(totalPages) }).id : choice;
    const fields = { bookId, page: pageNumber, text, memo, categoryIds: selected };
    if (editing) {
      updateQuote(editing.id, fields);
      onDone?.();
    } else {
      addQuote(fields);
      if (afterSave) afterSave();
      else router.push("/");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {!lockBookId && (
      <section className="flex flex-col gap-2">
        <label htmlFor="book" className="font-medium">
          책
        </label>
        {archive.books.length > 0 && (
          <select
            id="book"
            className={input}
            value={choice}
            onChange={(e) => chooseBook(e.target.value)}
          >
            <option value="">책을 선택하세요</option>
            {shownBooks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
                {b.author ? ` — ${b.author}` : ""}
              </option>
            ))}
            <option value={NEW_BOOK}>+ 새 책 등록</option>
          </select>
        )}
        {hiddenBooks > 0 && (
          <button
            type="button"
            onClick={() => setShowAllBooks(true)}
            className="self-start text-sm underline underline-offset-4 opacity-70"
          >
            이전 책 {hiddenBooks}권 더 보기
          </button>
        )}
        {choice === NEW_BOOK && (
          <div className="flex flex-col gap-2">
            <input
              className={input}
              placeholder="제목 (필수)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              aria-label="새 책 제목"
            />
            <input
              className={input}
              placeholder="저자 (선택)"
              value={newAuthor}
              onChange={(e) => setNewAuthor(e.target.value)}
              aria-label="새 책 저자"
            />
            <BookFields title={newTitle} genre={genre} onGenre={setGenre} coverUrl={coverUrl} onCover={setCoverUrl} totalPages={totalPages} onTotalPages={setTotalPages} />
          </div>
        )}
      </section>
      )}

      <section className="flex flex-col gap-2">
        <label htmlFor="page" className="font-medium">
          페이지 <span className="text-sm opacity-60">(선택)</span>
        </label>
        <input
          id="page"
          type="number"
          inputMode="numeric"
          min={1}
          className={input}
          value={page}
          onChange={(e) => setPage(e.target.value)}
        />
      </section>

      <section className="flex flex-col gap-2">
        <label htmlFor="text" className="font-medium">
          필사 문장
        </label>
        <PhotoToText
          onText={(t) => setText((cur) => (cur.trim() ? `${cur.trimEnd()}\n${t}` : t))}
          beside={<VoiceToText onText={(t) => setText((cur) => (cur.trim() ? `${cur.trimEnd()} ${t}` : t))} />}
        />
        <textarea
          id="text"
          rows={5}
          className={input}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </section>

      <section className="flex flex-col gap-2">
        <label htmlFor="memo" className="font-medium">
          내 생각 <span className="text-sm opacity-60">(선택)</span>
        </label>
        <textarea
          id="memo"
          rows={3}
          className={input}
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
        />
      </section>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-medium">카테고리 (여러 개 선택 가능)</legend>
        <div className="flex flex-wrap gap-2">
          {archive.categories.map((c) => (
            <label
              key={c.id}
              className={`cursor-pointer border px-3 py-1 text-sm ${
                selected.includes(c.id)
                  ? "border-foreground bg-foreground text-background"
                  : "border-black/20 dark:border-white/25"
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={selected.includes(c.id)}
                onChange={() => toggle(c.id)}
              />
              {c.name}
            </label>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            className={input}
            placeholder="새 카테고리 이름"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddCategory();
              }
            }}
            aria-label="새 카테고리 이름"
          />
          <button
            type="button"
            onClick={handleAddCategory}
            className="shrink-0 border border-black/20 px-3 dark:border-white/25"
          >
            추가
          </button>
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}

      <button type="submit" className=" bg-foreground py-3 text-background">
        저장
      </button>
    </form>
  );
}
