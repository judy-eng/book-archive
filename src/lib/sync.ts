// 이 브라우저의 보관함과 계정의 보관함을 맞추는 규칙. (네트워크와 저장소는 밖에서 받는다)
import { emptyArchive } from "./store";
import type { ArchiveData } from "./types";

export type SyncMeta = { owner: string; hash: string; version: number }; // 마지막으로 맞춘 상태
export type Remote = {
  load(): Promise<{ data: ArchiveData; version: number } | null>;
  /** 이미 행이 있으면 false */
  insert(data: ArchiveData): Promise<boolean>;
  /** 저장된 번호가 expected와 다르면 false */
  update(data: ArchiveData, expected: number): Promise<boolean>;
};
export type Local = {
  get(): ArchiveData;
  set(data: ArchiveData): void;
  getMeta(): SyncMeta | null;
  setMeta(meta: SyncMeta): void;
};

/** 키 순서와 상관없이 같은 내용이면 같은 문자열 (DB의 jsonb는 키 순서를 바꾼다) */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((v) => stableStringify(v ?? null)).join(",")}]`;
  if (typeof value === "object" && value !== null) {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function hashArchive(data: ArchiveData): string {
  const s = stableStringify(data);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return `${s.length}-${(h >>> 0).toString(36)}`;
}

/** 양쪽이 모두 바뀌었을 때: 어느 쪽도 잃지 않게 합친다. 같은 항목은 이 기기의 값을 쓴다. */
export function mergeArchive(local: ArchiveData, remote: ArchiveData): ArchiveData {
  const union = <T extends { id: string }>(a: T[], b: T[]) => {
    const ids = new Set(a.map((x) => x.id));
    return [...a, ...b.filter((x) => !ids.has(x.id))];
  };
  // 한 번도 손대지 않은 보관함은 합칠 때 계정의 설정을 덮어쓰지 않게 그대로 계정 것을 쓴다
  if (stableStringify(local) === stableStringify(emptyArchive())) return remote;
  return {
    version: 1,
    categoriesVersion: Math.max(local.categoriesVersion ?? 1, remote.categoriesVersion ?? 1),
    books: union(local.books, remote.books),
    categories: union(local.categories, remote.categories),
    quotes: union(local.quotes, remote.quotes),
  };
}

export async function syncOnce(userId: string, local: Local, remote: Remote, active: () => boolean = () => true): Promise<void> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const row = await remote.load();
    if (!active()) return;
    const meta = local.getMeta();
    const mine = meta?.owner === userId ? meta : null;
    const before = local.get();
    const beforeHash = hashArchive(before);
    // 다른 계정이 쓰던 데이터는 이 계정에 섞지 않는다
    const current = meta && !mine ? emptyArchive() : before;

    let next: ArchiveData;
    let version: number;
    if (!row) {
      next = current;
      if (!(await remote.insert(next))) continue;
      version = 1;
    } else {
      const localChanged = mine ? hashArchive(current) !== mine.hash : true;
      const remoteChanged = mine ? row.version !== mine.version : true;
      next = !localChanged ? row.data : !remoteChanged ? current : mergeArchive(current, row.data);
      version = row.version;
      if (hashArchive(next) !== hashArchive(row.data)) {
        if (!(await remote.update(next, row.version))) continue;
        version = row.version + 1;
      }
    }
    if (!active()) return;

    // 주고받는 사이에 이 기기에서 또 바뀌었으면 덮어쓰지 않고 한 번 더 맞춘다
    if (hashArchive(local.get()) !== beforeHash) {
      if (next !== row?.data) local.setMeta({ owner: userId, hash: hashArchive(next), version });
      continue;
    }
    if (hashArchive(next) !== beforeHash) local.set(next);
    local.setMeta({ owner: userId, hash: hashArchive(next), version });
    return;
  }
  throw new Error("sync-conflict");
}
