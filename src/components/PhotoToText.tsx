"use client";

import { useRef, useState } from "react";

const MAX_SIDE = 1600; // 긴 변 기준 (PLAN.md 3장 8번)

/** 사진을 긴 변 1,600px 이하의 JPEG로 줄여서 base64로 만든다 */
async function shrinkToJpeg(file: File): Promise<{ mimeType: string; data: string }> {
  const bitmap = await createImageBitmap(file); // 사진의 회전 정보를 반영해서 읽는다
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#ffffff"; // 투명한 png 배경
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  if (!blob) throw new Error("jpeg");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return { mimeType: "image/jpeg", data: btoa(binary) };
}

/** beside: 사진 버튼 옆에 놓을 다른 입력 방법 (음성) */
export default function PhotoToText({ onText, beside }: { onText: (text: string) => void; beside?: React.ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // 같은 사진을 다시 고를 수 있게
    if (!file) return;
    setLoading(true);
    setIsError(false);
    setMessage("");
    try {
      const image = await shrinkToJpeg(file);
      const res = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(image),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setMessage(data.error ?? "글자를 읽지 못했어요. 직접 입력해주세요.");
      } else if (!data.text) {
        setIsError(true);
        setMessage("사진에서 글자를 찾지 못했어요. 글자가 잘 보이게 다시 찍거나 직접 입력해주세요.");
      } else {
        onText(data.text);
        setMessage("읽은 글자를 아래 입력칸에 넣었어요. 틀린 곳이 있을 수 있으니 저장 전에 확인해주세요.");
      }
    } catch {
      setIsError(true);
      setMessage("사진을 읽지 못했어요. 다른 사진으로 해보거나 직접 입력해주세요.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={handleFile}
        aria-label="필사할 책 페이지 사진"
      />
      <div className="flex flex-wrap items-start gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={loading}
        className="border border-black/20 px-3 py-2 text-sm disabled:opacity-50 dark:border-white/25"
      >
        {loading ? "글자 읽는 중…" : "📷 사진으로 입력"}
      </button>
      {beside}
      </div>
      {message && (
        <p role={isError ? "alert" : "status"} className={`text-sm ${isError ? "text-red-600" : "opacity-70"}`}>
          {message}
        </p>
      )}
      <p className="text-xs opacity-60">사진은 글자를 읽는 데만 쓰고 저장하지 않아요. 읽는 동안 AI(Gemini)로 전송돼요.</p>
    </div>
  );
}
