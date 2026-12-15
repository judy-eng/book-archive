"use client";

// 오늘의 한 문장 기록을 localStorage에 둔다 (보관함과 별도 키).
import { useSyncExternalStore } from "react";
import { emptyTodayState, type TodayState } from "./today";

export const TODAY_KEY = "pilsa-today-v1";

let cachedRaw: string | null | undefined;
let cached: TodayState = emptyTodayState();
const listeners = new Set<() => void>();

function read(): TodayState {
  const raw = localStorage.getItem(TODAY_KEY);
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  cached = emptyTodayState();
  if (raw) {
    try {
      const p = JSON.parse(raw) as TodayState;
      if (p && typeof p.shownAt === "object" && p.shownAt !== null) {
        cached = { today: p.today ?? null, shownAt: p.shownAt };
      }
    } catch {
      // 깨진 기록은 처음부터 다시
    }
  }
  return cached;
}

function subscribe(l: () => void) {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
}

export function useTodayState(): TodayState | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function writeTodayState(next: TodayState) {
  localStorage.setItem(TODAY_KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}
