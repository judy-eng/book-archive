import { readTextFromImage } from "@/lib/ai";
import { fail, failFromError } from "@/lib/http";
import { createRateLimiter, limitResponse } from "@/lib/rateLimit";

// Vercel Functions의 요청 한도가 4.5MB라서, base64(약 4/3배)로 보내도 넘지 않게 3MB로 둔다
const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 디코드한 사진 크기
const MAX_BODY_CHARS = 4.5 * 1024 * 1024; // base64는 약 4/3배
const MAX_TEXT_CHARS = 5000;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

const checkLimit = createRateLimiter();

export async function POST(req: Request) {
  const limited = limitResponse(checkLimit, req);
  if (limited) return limited;

  const raw = await req.text();
  if (raw.length > MAX_BODY_CHARS) return fail("사진이 너무 커요. 3MB 이하로 올려주세요.", 413);

  let body: { mimeType?: unknown; data?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("요청 형식이 올바르지 않아요.", 400);
  }

  const { mimeType, data } = body;
  if (typeof mimeType !== "string" || !ALLOWED.has(mimeType)) {
    return fail("jpeg, png, webp 사진만 읽을 수 있어요.", 400);
  }
  if (typeof data !== "string" || data.length === 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
    return fail("사진 데이터가 올바르지 않아요.", 400);
  }
  if (Math.floor((data.length * 3) / 4) > MAX_IMAGE_BYTES) {
    return fail("사진이 너무 커요. 3MB 이하로 올려주세요.", 413);
  }

  try {
    const text = (await readTextFromImage({ base64: data, mimeType })).slice(0, MAX_TEXT_CHARS);
    return Response.json({ text });
  } catch (e) {
    return failFromError(e, "ocr_error");
  }
}
