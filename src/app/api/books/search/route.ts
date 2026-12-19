import { makeSearchBookCovers } from "@/lib/agent/external";
import { fail } from "@/lib/http";
import { createRateLimiter, limitResponse } from "@/lib/rateLimit";

const checkLimit = createRateLimiter();

// GET /api/books/search?q=책제목 → 표지 이미지 후보 (책 등록 화면의 "표지 불러오기")
export async function GET(req: Request) {
  const limited = limitResponse(checkLimit, req);
  if (limited) return limited;

  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (!q) return fail("책 제목을 먼저 입력해주세요.", 400);
  if (q.length > 100) return fail("검색어는 100자까지만 쓸 수 있어요.", 400);

  const key = process.env.KAKAO_REST_API_KEY;
  if (!key) return fail("책 검색이 설정되지 않았어요.", 503);
  try {
    return Response.json({ items: await makeSearchBookCovers(key)(q) });
  } catch {
    return fail("표지를 찾지 못했어요. 잠시 뒤에 다시 시도하거나 사진을 올려주세요.", 502);
  }
}
