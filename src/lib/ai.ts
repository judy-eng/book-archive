// AI 호출 코드는 이 파일에만 둔다 (PLAN.md 4.9). 다른 AI로 바꿀 때 이 파일만 고친다.
// 서버(API Route)에서만 import할 것. 키는 GEMINI_API_KEY에서 읽는다.
import { GoogleGenAI } from "@google/genai";

export type AiErrorCode = "not_configured" | "rate_limited" | "unavailable" | "bad_response";

export class AiError extends Error {
  code: AiErrorCode;
  constructor(code: AiErrorCode, message: string) {
    super(message);
    this.name = "AiError";
    this.code = code;
  }
}

export type AiToolDef = {
  name: string;
  description: string;
  parameters: Record<string, unknown>; // JSON Schema (type: "object")
};
export type AiToolCall = { id: string; name: string; args: Record<string, unknown> };
export type AiToolResult = { callId: string; name: string; result: unknown };
/** 대화 기록. 안의 모양은 이 파일만 안다 (다음 호출에 그대로 돌려주면 된다). */
export type AiHistory = readonly unknown[];
export type AiTurn = { text: string; toolCalls: AiToolCall[]; history: AiHistory };

const DEFAULT_MODEL = "gemini-3.8-flash";

function client(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AiError("not_configured", "GEMINI_API_KEY가 설정되지 않았어요.");
  return new GoogleGenAI({ apiKey });
}

function modelName(): string {
  // 환경변수에 값이 여러 번 붙여넣어지거나 공백이 섞여도 첫 줄의 이름만 쓴다
  const first = (process.env.GEMINI_MODEL ?? "").split(/\s+/).find(Boolean);
  return first || DEFAULT_MODEL;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// SDK의 자체 재시도는 끄고(아래 withRetry만 쓴다), 한 번 호출은 30초까지만 기다린다
const REQUEST_OPTIONS = { maxRetries: 0, timeout: 30_000 };

/** 한도 초과(429)나 일시적 오류(5xx)는 두 번까지 기다렸다가 다시 시도한다 */
async function withRetry<T>(call: () => Promise<T>): Promise<T> {
  const waits = [1500, 4000];
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (e) {
      if (e instanceof AiError) throw e;
      const status = (e as { status?: number }).status;
      // 월 지출 한도를 다 쓴 경우는 다시 시도해도 소용없다
      if (status === 429 && /spend(ing)? cap/i.test(String((e as Error).message))) {
        throw new AiError("rate_limited", "이번 달 AI 사용 한도를 다 써서 지금은 답할 수 없어요.");
      }
      const retryable = status === 429 || (status !== undefined && status >= 500);
      if (!retryable) throw new AiError("bad_response", `AI 호출에 실패했어요. (${String(e)})`);
      if (attempt >= waits.length) {
        throw status === 429
          ? new AiError("rate_limited", "AI 무료 사용 한도를 넘었어요. 잠시 뒤에 다시 시도해주세요.")
          : new AiError("unavailable", "AI 서비스가 잠시 불안정해요. 잠시 뒤에 다시 시도해주세요.");
      }
      await sleep(waits[attempt]);
    }
  }
}

/**
 * 도구를 쓰는 에이전트의 한 턴.
 * 처음에는 userMessage를, 도구를 실행한 뒤에는 toolResults를 넣고 돌려받은 history를 다음 호출에 그대로 넘긴다.
 */
export async function runWithTools(opts: {
  system: string;
  tools: AiToolDef[];
  history?: AiHistory;
  userMessage?: string;
  toolResults?: AiToolResult[];
}): Promise<AiTurn> {
  const added: unknown[] = [];
  if (opts.userMessage !== undefined) {
    added.push({ type: "user_input", content: [{ type: "text", text: opts.userMessage }] });
  }
  for (const r of opts.toolResults ?? []) {
    added.push({
      type: "function_result",
      name: r.name,
      call_id: r.callId,
      result: JSON.stringify(r.result),
    });
  }
  const input = [...(opts.history ?? []), ...added];

  const ai = client();
  const interaction = await withRetry(() =>
    ai.interactions.create({
      model: modelName(),
      system_instruction: opts.system,
      tools: opts.tools.map((t) => ({
        type: "function" as const,
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      })),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      input: input as any,
      store: false, // 대화 기록은 우리가 들고 있고, 서버에는 남기지 않는다
      generation_config: { thinking_level: "low" },
    }, REQUEST_OPTIONS),
  );

  const steps = interaction.steps ?? [];
  const toolCalls: AiToolCall[] = [];
  for (const step of steps) {
    if (step.type === "function_call") {
      toolCalls.push({
        id: step.id,
        name: step.name,
        args: (step.arguments ?? {}) as Record<string, unknown>,
      });
    }
  }
  return { text: interaction.output_text ?? "", toolCalls, history: [...input, ...steps] };
}

/** 사진 속 글자를 읽어서 돌려준다 (PLAN.md 3장 8번) */
export async function readTextFromImage(opts: {
  base64: string;
  mimeType: string;
}): Promise<string> {
  const ai = client();
  const interaction = await withRetry(() =>
    ai.interactions.create({
      model: modelName(),
      system_instruction:
        "너는 책 페이지 사진 속 글자를 옮겨 적는 도구다. 본문 글자를 줄바꿈을 살려 그대로 적는다. " +
        "쪽 번호, 머리글, 바닥글은 적지 않는다. 설명, 요약, 번역, 따옴표, 머리말을 붙이지 않는다. " +
        "글자가 흐려서 확실하지 않은 부분도 추측해서 지어내지 말고 보이는 만큼만 적는다. " +
        "읽을 수 있는 글자가 없으면 빈 문자열만 돌려준다.",
      input: [
        { type: "text", text: "이 사진의 글자를 그대로 옮겨 적어줘." },
        { type: "image", data: opts.base64, mime_type: opts.mimeType },
      ] as never,
      store: false,
      generation_config: { temperature: 0, thinking_level: "low" },
    }, REQUEST_OPTIONS),
  );
  return (interaction.output_text ?? "").trim();
}
