"use client";

import { useRef, useState } from "react";
import { GENRES } from "@/lib/books";
import { fileToCoverDataUrl } from "@/lib/image";
import BookCover from "./BookCover";

const input = "w-full rounded-lg border border-black/20 bg-transparent px-3 py-2 dark:border-white/25";
type Candidate = { title: string; by: string; thumbnail: string };

/** 책의 장르와 표지 이미지 입력. 표지는 책 제목으로 검색해서 불러오거나 사진을 올린다. */
export default function BookFields({
  title,
  genre,
  onGenre,
  coverUrl,
  onCover,
  totalPages,
  onTotalPages,
}: {
  title: string;
  genre: string;
  onGenre: (g: string) => void;
  coverUrl: string;
  onCover: (url: string) => void;
  totalPages: string;
  onTotalPages: (v: string) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);

  async function search() {
    setMessage("");
    setCandidates([]);
    if (!title.trim()) return setMessage("책 제목을 먼저 입력해주세요.");
    setBusy(true);
    try {
      const res = await fetch(`/api/books/search?q=${encodeURIComponent(title.trim())}`);
      const data = await res.json();
      if (!res.ok) return setMessage(data.error ?? "표지를 찾지 못했어요.");
      if (data.items.length === 0) return setMessage("표지가 있는 책을 찾지 못했어요. 사진을 올려주세요.");
      setCandidates(data.items);
    } catch {
      setMessage("서버에 연결하지 못했어요. 잠시 뒤에 다시 시도해주세요.");
    } finally {
      setBusy(false);
    }
  }

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setMessage("");
    try {
      onCover(await fileToCoverDataUrl(f));
      setCandidates([]);
    } catch {
      setMessage("이 사진은 표지로 쓸 수 없어요. 다른 사진으로 해보세요.");
    }
  }

  const btn = "rounded-lg border border-black/20 px-3 py-1.5 text-sm disabled:opacity-50 dark:border-white/25";
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">장르 <span className="opacity-60">(선택)</span></span>
        <select className={input} value={genre} onChange={(e) => onGenre(e.target.value)} aria-label="장르">
          <option value="">장르를 선택하세요</option>
          {GENRES.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">전체 쪽수 <span className="opacity-60">(선택, 진행률 표시용)</span></span>
        <input className={input} type="number" inputMode="numeric" min={1} value={totalPages} onChange={(e) => onTotalPages(e.target.value)} aria-label="전체 쪽수" />
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">표지 이미지 <span className="opacity-60">(선택)</span></span>
        <div className="flex items-start gap-3">
          {coverUrl && <BookCover title={title || "표지"} coverUrl={coverUrl} className="w-20 shrink-0" />}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={search} disabled={busy} className={btn}>
              {busy ? "찾는 중…" : "표지 불러오기"}
            </button>
            <button type="button" onClick={() => file.current?.click()} className={btn}>사진 올리기</button>
            {coverUrl && <button type="button" onClick={() => onCover("")} className={btn}>표지 지우기</button>}
            <input ref={file} type="file" accept="image/*" className="hidden" onChange={upload} />
          </div>
        </div>
        {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
        {candidates.length > 0 && (
          <div>
            <p className="mb-1 text-xs opacity-60">마음에 드는 표지를 눌러주세요.</p>
            <ul className="flex flex-wrap gap-2">
              {candidates.map((c) => (
                <li key={c.thumbnail}>
                  <button type="button" onClick={() => { onCover(c.thumbnail); setCandidates([]); }} className="block w-20 text-left" title={`${c.title} — ${c.by}`}>
                    <BookCover title={c.title} coverUrl={c.thumbnail} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
