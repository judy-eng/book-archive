"use client";

import { useRef, useState } from "react";
import { FOLDER_ACCESSORIES, FOLDER_COLORS, FOLDER_FACES, normalizeFolder, trimSticker, type FolderStyle } from "@/lib/folder";
import { fileToCoverDataUrl } from "@/lib/image";
import { setFolderStyle } from "@/lib/store";
import type { Category } from "@/lib/types";
import FolderArt from "./FolderArt";

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-sm ${on ? "border-foreground bg-foreground text-background" : "border-black/20 dark:border-white/25"}`;

/** 폴더 꾸미기 패널. 고를 때마다 바로 저장한다. */
export default function FolderEditor({ category, onClose }: { category: Category; onClose: () => void }) {
  const style = normalizeFolder(category.folder);
  const set = (patch: Partial<FolderStyle>) => setFolderStyle(category.id, { ...style, ...patch });
  const file = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setError("");
    try {
      // 사진이 잘 보이게 얼굴은 끈다 (원하면 다시 켤 수 있다)
      set({ photo: await fileToCoverDataUrl(f), face: "none" });
    } catch {
      setError("이 사진은 넣을 수 없어요. 저장 공간이 부족하거나 읽을 수 없는 파일이에요.");
    }
  }

  return (
    <section aria-label={`${category.name} 폴더 꾸미기`} className="flex flex-col gap-3 rounded-xl border border-black/10 p-4 dark:border-white/15">
      <div className="flex items-center gap-3">
        <FolderArt style={style} className="w-24" />
        <h2 className="flex-1 font-medium">{category.name} 폴더 꾸미기</h2>
        <button type="button" onClick={onClose} className="rounded-lg bg-foreground px-4 py-1.5 text-sm text-background">완료</button>
      </div>

      <div role="group" aria-label="사진" className="flex flex-wrap items-center gap-2">
        <span className="w-12 shrink-0 whitespace-nowrap text-sm opacity-60">사진</span>
        <button type="button" onClick={() => file.current?.click()} className={chip(false)}>
          {style.photo ? "사진 바꾸기" : "내 사진 넣기"}
        </button>
        {style.photo && (
          <button type="button" onClick={() => set({ photo: undefined })} className={chip(false)}>
            사진 지우기
          </button>
        )}
        <input ref={file} type="file" accept="image/*" className="hidden" aria-label="폴더 사진 파일" onChange={upload} />
        {error && <p role="alert" className="w-full text-sm text-red-600">{error}</p>}
      </div>

      <div role="group" aria-label="색" className="flex flex-wrap gap-2">
        {Object.entries(FOLDER_COLORS).map(([key, c]) => (
          <button
            key={key}
            type="button"
            aria-label={c.label}
            aria-pressed={style.color === key}
            title={c.label}
            onClick={() => set({ color: key as FolderStyle["color"] })}
            className={`h-8 w-8 rounded-full border border-black/15 ${style.color === key ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : ""}`}
            style={{ background: c.value }}
          />
        ))}
      </div>

      <div role="group" aria-label="얼굴" className="flex flex-wrap items-center gap-2">
        <span className="w-12 shrink-0 whitespace-nowrap text-sm opacity-60">얼굴</span>
        {Object.entries(FOLDER_FACES).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={style.face === key} onClick={() => set({ face: key as FolderStyle["face"] })} className={chip(style.face === key)}>
            {label}
          </button>
        ))}
      </div>

      <div role="group" aria-label="장식" className="flex flex-wrap items-center gap-2">
        <span className="w-12 shrink-0 whitespace-nowrap text-sm opacity-60">장식</span>
        {Object.entries(FOLDER_ACCESSORIES).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={style.accessory === key} onClick={() => set({ accessory: key as FolderStyle["accessory"] })} className={chip(style.accessory === key)}>
            {label}
          </button>
        ))}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <span className="w-12 shrink-0 whitespace-nowrap opacity-60">스티커</span>
        <input
          className="w-24 rounded-lg border border-black/20 bg-transparent px-3 py-1.5 dark:border-white/25"
          placeholder="✨"
          value={style.sticker}
          onChange={(e) => set({ sticker: trimSticker(e.target.value) })}
        />
        <span className="opacity-50">이모지나 글자 2개까지</span>
      </label>
    </section>
  );
}
