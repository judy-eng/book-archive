import { AiError } from "./ai";

const STATUS: Record<AiError["code"], number> = {
  not_configured: 503,
  rate_limited: 429,
  unavailable: 503,
  bad_response: 502,
};

export const fail = (message: string, status: number) => Response.json({ error: message }, { status });

/** API Route에서 AI 호출이 실패했을 때 사용자에게 보여줄 응답으로 바꾼다 */
export function failFromError(e: unknown, logLabel: string): Response {
  if (e instanceof AiError) return fail(e.message, STATUS[e.code]);
  console.error(logLabel, e);
  return fail("처리 중 오류가 났어요. 잠시 뒤에 다시 시도해주세요.", 500);
}
