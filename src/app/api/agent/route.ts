import { AiError, runWithTools } from "@/lib/ai";
import { makeSearchBooks, makeSearchYoutube } from "@/lib/agent/external";
import { runAgent, type Mode } from "@/lib/agent/run";
import { validateArchive } from "@/lib/validate";

const MAX_MESSAGE_LENGTH = 500;
const MAX_QUOTES = 500;
const MAX_BODY_BYTES = 1_500_000;

const STATUS: Record<AiError["code"], number> = {
  not_configured: 503,
  rate_limited: 429,
  unavailable: 503,
  bad_response: 502,
};

const fail = (message: string, status: number) => Response.json({ error: message }, { status });

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return fail("보낸 데이터가 너무 커요.", 413);

  let body: { mode?: unknown; message?: unknown; archive?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("요청 형식이 올바르지 않아요.", 400);
  }

  const mode = body.mode;
  if (mode !== "ask" && mode !== "today") return fail("mode는 ask 또는 today여야 해요.", 400);

  const archive = validateArchive(body.archive);
  if (!archive) return fail("아카이브 데이터 형식이 올바르지 않아요.", 400);
  if (archive.quotes.length > MAX_QUOTES) {
    return fail(`문장은 ${MAX_QUOTES}개까지만 보낼 수 있어요.`, 413);
  }

  let message: string | undefined;
  if (mode === "ask") {
    message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message) return fail("물어볼 내용을 입력해주세요.", 400);
    if (message.length > MAX_MESSAGE_LENGTH) {
      return fail(`질문은 ${MAX_MESSAGE_LENGTH}자까지만 쓸 수 있어요.`, 400);
    }
  }

  try {
    // 키가 있는 바깥 검색 도구만 켠다
    const kakaoKey = process.env.KAKAO_REST_API_KEY;
    const youtubeKey = process.env.YOUTUBE_API_KEY;
    const external = {
      searchBooks: kakaoKey ? makeSearchBooks(kakaoKey) : undefined,
      searchYoutube: youtubeKey ? makeSearchYoutube(youtubeKey) : undefined,
    };
    const result = await runAgent({
      mode: mode as Mode,
      message,
      archive,
      ai: { runWithTools },
      external,
    });
    return Response.json(result);
  } catch (e) {
    if (e instanceof AiError) return fail(e.message, STATUS[e.code]);
    console.error("agent_error", e);
    return fail("처리 중 오류가 났어요. 잠시 뒤에 다시 시도해주세요.", 500);
  }
}
