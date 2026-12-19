"use client";

// 로그인 상태와 동기화 실행. 화면은 useAccount()만 본다.
import { useSyncExternalStore } from "react";
import { clearArchive, getArchive, replaceArchive, subscribeArchive } from "./store";
import { supabase } from "./supabase";
import { hashArchive, syncOnce, type Local, type Remote, type SyncMeta } from "./sync";
import { TODAY_KEY } from "./todayStore";
import type { ArchiveData } from "./types";
import { validateArchive } from "./validate";

const META_KEY = "pilsa-sync-v1";

export type Account = {
  ready: boolean;
  userId: string | null;
  email: string | null;
  sync: "idle" | "syncing" | "saved" | "error";
};
const initial: Account = { ready: false, userId: null, email: null, sync: "idle" };
let account = initial;
const listeners = new Set<() => void>();
function set(patch: Partial<Account>) {
  account = { ...account, ...patch };
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}
export function useAccount(): Account {
  return useSyncExternalStore(subscribe, () => account, () => initial);
}

const local: Local = {
  get: getArchive,
  set: replaceArchive,
  getMeta() {
    try {
      return JSON.parse(localStorage.getItem(META_KEY) ?? "null") as SyncMeta | null;
    } catch {
      return null;
    }
  },
  setMeta: (m) => localStorage.setItem(META_KEY, JSON.stringify(m)),
};

function remoteFor(userId: string): Remote {
  const table = () => supabase().from("archives");
  return {
    async load() {
      const { data, error } = await table().select("data, version").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const archive = validateArchive(data.data);
      if (!archive) throw new Error("bad-remote-data");
      return { data: archive, version: data.version as number };
    },
    async insert(archive: ArchiveData) {
      const { error } = await table().insert({ user_id: userId, data: archive, version: 1 });
      if (error && error.code !== "23505") throw error; // 23505: 이미 있음
      return !error;
    },
    async update(archive, expected) {
      const { data, error } = await table()
        .update({ data: archive, version: expected + 1, updated_at: new Date().toISOString() })
        .eq("user_id", userId)
        .eq("version", expected)
        .select("version");
      if (error) throw error;
      return data.length === 1;
    },
  };
}

// 동기화는 한 번에 하나씩만 돌린다
let queue: Promise<boolean> = Promise.resolve(true);
export function syncNow(): Promise<boolean> {
  return (queue = queue.then(async () => {
    const userId = account.userId;
    if (!userId) return true;
    set({ sync: "syncing" });
    try {
      await syncOnce(userId, local, remoteFor(userId), () => account.userId === userId);
      if (account.userId === userId) set({ sync: "saved" });
      return true;
    } catch {
      set({ sync: "error" });
      return false;
    }
  }));
}

let started = false;
/** 앱이 열릴 때 한 번: 로그인 상태를 따라가며 바뀔 때마다 맞춘다 */
export function startSync() {
  if (started) return;
  started = true;

  supabase().auth.onAuthStateChange((_event, session) => {
    const userId = session?.user.id ?? null;
    const changed = userId !== account.userId;
    set({ ready: true, userId, email: session?.user.email ?? null, ...(changed ? { sync: "idle" as const } : {}) });
    // 이 콜백 안에서 Supabase를 바로 부르면 멈출 수 있어서 한 박자 뒤에 실행한다
    if (changed && userId) setTimeout(syncNow, 0);
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  subscribeArchive(() => {
    const meta = local.getMeta();
    if (!account.userId || (meta?.owner === account.userId && meta.hash === hashArchive(getArchive()))) return;
    clearTimeout(timer);
    timer = setTimeout(syncNow, 1500);
  });
  // 다른 기기에서 바뀐 내용을 돌아왔을 때 가져온다
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void syncNow();
  });
  window.addEventListener("online", () => void syncNow());
}

/** 저장을 마치고 로그아웃한 뒤 이 브라우저의 기록을 지운다 (계정에는 남는다) */
export async function logout(confirmUnsaved: () => boolean): Promise<void> {
  if (!(await syncNow()) && !confirmUnsaved()) return;
  const { error } = await supabase().auth.signOut({ scope: "local" });
  if (error) return;
  set({ userId: null, email: null, sync: "idle" });
  localStorage.removeItem(META_KEY);
  localStorage.removeItem(TODAY_KEY);
  clearArchive();
}
