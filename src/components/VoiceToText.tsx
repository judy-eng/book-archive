"use client";

// 음성으로 입력: 브라우저의 음성 인식(Web Speech API)을 쓴다. 우리 서버로는 아무것도 보내지 않는다.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type Result = { isFinal: boolean; 0: { transcript: string } };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<Result> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type SpeechWindow = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

const recognitionClass = () => {
  const w = window as unknown as SpeechWindow;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const noSubscribe = () => () => {};

const ERRORS: Record<string, string> = {
  "not-allowed": "마이크가 허용되지 않았어요. 주소창의 자물쇠 아이콘에서 마이크를 허용해주세요.",
  "service-not-allowed": "이 브라우저에서는 음성 인식을 쓸 수 없어요.",
  "audio-capture": "마이크를 찾지 못했어요. 연결을 확인해주세요.",
  "no-speech": "소리가 들리지 않았어요. 다시 눌러 말해주세요.",
  network: "음성 인식 서버에 연결하지 못했어요. 인터넷 연결을 확인해주세요.",
};

export default function VoiceToText({ onText }: { onText: (text: string) => void }) {
  const supported = useSyncExternalStore(noSubscribe, () => Boolean(recognitionClass()), () => true);
  const current = useRef<Recognition | null>(null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");

  // 화면을 벗어나면 마이크를 끈다
  useEffect(
    () => () => {
      current.current?.abort();
      current.current = null;
      setListening(false);
      setInterim("");
    },
    [],
  );

  function start() {
    const Recognition = recognitionClass();
    if (!Recognition) return;
    const r = new Recognition();
    r.lang = "ko-KR";
    r.continuous = true;
    r.interimResults = true;
    let done = 0; // 이미 입력칸에 넣은 결과 수 (같은 말이 두 번 들어가지 않게)
    r.onresult = (e) => {
      if (current.current !== r) return;
      let pending = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const said = result[0].transcript.trim();
        if (!result.isFinal) pending += said;
        else if (i >= done) {
          done = i + 1;
          if (said) onText(said);
        }
      }
      setInterim(pending);
    };
    r.onerror = (e) => {
      if (current.current === r && e.error !== "aborted") setError(ERRORS[e.error] ?? "음성을 인식하지 못했어요. 직접 입력해주세요.");
    };
    r.onend = () => {
      if (current.current !== r) return;
      current.current = null;
      setListening(false);
      setInterim("");
    };
    setError("");
    try {
      r.start(); // 처음이면 브라우저가 마이크 허용을 묻는다
      current.current = r;
      setListening(true);
    } catch {
      setError("음성 인식을 시작하지 못했어요. 잠시 뒤에 다시 눌러주세요.");
    }
  }

  if (!supported) return <p className="w-full text-xs opacity-60">이 브라우저는 음성 입력을 지원하지 않아요. Chrome, Edge, Safari에서 써주세요.</p>;

  return (
    <>
      <button
        type="button"
        aria-pressed={listening}
        onClick={() => (listening ? current.current?.stop() : start())}
        className={`border px-3 py-2 text-sm ${listening ? "border-red-600 text-red-600" : "border-black/20 dark:border-white/25"}`}
      >
        {listening ? "■ 듣는 중 · 눌러서 마치기" : "🎙️ 음성으로 입력"}
      </button>
      {listening && <p role="status" className="w-full text-sm opacity-70">{interim || "말씀해주세요."}</p>}
      {error && <p role="alert" className="w-full text-sm text-red-600">{error}</p>}
      <p className="w-full text-xs opacity-60">음성은 저장하지 않아요. 글자로 바꾸는 동안 브라우저 회사(예: Google, Apple)의 서버로 전송될 수 있어요.</p>
    </>
  );
}
