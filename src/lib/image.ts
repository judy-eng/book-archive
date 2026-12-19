// 브라우저에서 사진을 작게 줄여서 data URL(jpeg)로 바꾼다. 책 표지처럼 저장해둘 작은 이미지에 쓴다.
export const MAX_COVER_CHARS = 200_000;

export async function fileToCoverDataUrl(file: File, maxSide = 360, quality = 0.8): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const url = canvas.toDataURL("image/jpeg", quality);
  if (url.length > MAX_COVER_CHARS) throw new Error("too_large");
  return url;
}
