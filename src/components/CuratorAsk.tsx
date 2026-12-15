"use client";

import { useState } from "react";
import type { AgentAnswer as Answer, TraceStep } from "@/lib/agent/run";
import { touchViewed, useArchive } from "@/lib/store";
import AgentAnswer from "./AgentAnswer";

const MAX_QUOTES = 500;

export default function CuratorAsk() {
  const archive = useArchive();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [askId, setAskId] = useState(0); // 새 답이 올 때마다 "더 보기" 상태를 처음으로 되돌리는 열쇠
  const [result, setResult] = useState<{
    answer: Answer;
    trace: TraceStep[];
    needsClarification?: string;
  } | null>(null);

  if (!archive) return null;
  const snapshot = archive;

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() || loading) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      // 문장이 500개를 넘으면 최근 500개만 보낸다 (알려진 한계)
      const quotes = [...snapshot.quotes]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, MAX_QUOTES);
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "ask", message, archive: { ...snapshot, quotes } }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "답을 받지 못했어요.");
      } else {
        setAskId((n) => n + 1);
        setResult(data);
        touchViewed(data.answer.myQuotes.map((m: { quoteId: string }) => m.quoteId));
      }
    } catch {
      setError("서버에 연결하지 못했어요. 잠시 뒤에 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mb-8 flex flex-col gap-3">
      <h2 className="font-medium">큐레이터에게 묻기</h2>
      <form onSubmit={ask} className="flex gap-2">
        <input
          className="min-w-0 flex-1 rounded-lg border border-black/20 bg-transparent px-3 py-2 dark:border-white/25"
          placeholder="예: 요즘 인간관계 때문에 지쳐"
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-label="큐레이터에게 묻기"
        />
        <button
          type="submit"
          disabled={loading || !message.trim()}
          className="shrink-0 rounded-lg bg-foreground px-4 text-background disabled:opacity-50"
        >
          {loading ? "찾는 중…" : "묻기"}
        </button>
      </form>
      <p className="text-xs opacity-60">
        질문과 저장한 문장이 AI(Gemini)로 전송돼요. 무료 등급에서는 Google이 제품 개선에 쓸 수 있으니
        민감한 내용은 넣지 마세요.
      </p>
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      {result?.needsClarification && (
        <p className="text-sm opacity-70">질문이 조금 모호해서 되물어요. 아래에 이어서 답해주세요.</p>
      )}
      {result && (
        <AgentAnswer
          key={askId}
          answer={result.answer}
          trace={result.trace}
          archive={archive}
        />
      )}
    </section>
  );
}
