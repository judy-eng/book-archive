import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyArchive } from "../src/lib/store";
import { hashArchive, syncOnce, type Local, type Remote, type SyncMeta } from "../src/lib/sync";
import type { ArchiveData } from "../src/lib/types";

const withBooks = (...ids: string[]): ArchiveData => ({ ...emptyArchive(), books: ids.map((id) => ({ id, title: id, createdAt: "2026-01-01" })) });
const ids = (d: ArchiveData) => d.books.map((b) => b.id).sort();

function server() {
  const rows = new Map<string, { data: ArchiveData; version: number }>();
  const remote = (user: string): Remote => ({
    load: async () => structuredClone(rows.get(user) ?? null),
    insert: async (data) => !rows.has(user) && !!rows.set(user, { data: structuredClone(data), version: 1 }),
    update: async (data, expected) => {
      if (rows.get(user)?.version !== expected) return false;
      rows.set(user, { data: structuredClone(data), version: expected + 1 });
      return true;
    },
  });
  return { rows, remote };
}

function device(initial = emptyArchive()) {
  let data = initial;
  let meta: SyncMeta | null = null;
  const local: Local = { get: () => data, set: (d) => (data = d), getMeta: () => meta, setMeta: (m) => (meta = m) };
  return { local, get data() { return data; }, edit: (d: ArchiveData) => (data = d), clear: () => { data = emptyArchive(); meta = null; } };
}

test("동기화: 처음 로그인하면 올리고, 새 기기에서는 내려받는다", async () => {
  const s = server();
  const pc = device(withBooks("a"));
  await syncOnce("u1", pc.local, s.remote("u1"));
  assert.deepEqual(ids(s.rows.get("u1")!.data), ["a"]);
  const phone = device();
  await syncOnce("u1", phone.local, s.remote("u1"));
  assert.deepEqual(ids(phone.data), ["a"]);
  assert.equal(s.rows.get("u1")!.version, 1, "바뀐 것이 없으면 다시 저장하지 않는다");
});

test("동기화: 한 기기에서 지운 책은 다른 기기에서도 지워진다", async () => {
  const s = server();
  const pc = device(withBooks("a", "b"));
  const phone = device();
  await syncOnce("u1", pc.local, s.remote("u1"));
  await syncOnce("u1", phone.local, s.remote("u1"));
  pc.edit(withBooks("a"));
  await syncOnce("u1", pc.local, s.remote("u1"));
  await syncOnce("u1", phone.local, s.remote("u1"));
  assert.deepEqual(ids(phone.data), ["a"]);
});

test("동기화: 두 기기에서 각각 추가하면 둘 다 남는다", async () => {
  const s = server();
  const pc = device(withBooks("a"));
  const phone = device();
  await syncOnce("u1", pc.local, s.remote("u1"));
  await syncOnce("u1", phone.local, s.remote("u1"));
  pc.edit(withBooks("a", "pc"));
  phone.edit(withBooks("a", "phone"));
  await syncOnce("u1", pc.local, s.remote("u1"));
  await syncOnce("u1", phone.local, s.remote("u1"));
  assert.deepEqual(ids(s.rows.get("u1")!.data), ["a", "pc", "phone"]);
  assert.deepEqual(ids(phone.data), ["a", "pc", "phone"]);
});

test("동기화: 다른 계정의 데이터는 새 계정에 섞이지 않는다", async () => {
  const s = server();
  const shared = device(withBooks("secret"));
  await syncOnce("u1", shared.local, s.remote("u1"));
  await syncOnce("u2", shared.local, s.remote("u2"));
  assert.deepEqual(ids(s.rows.get("u2")!.data), []);
  assert.deepEqual(ids(shared.data), []);
  assert.deepEqual(ids(s.rows.get("u1")!.data), ["secret"]);
});

test("동기화: 받는 도중에 추가한 책을 덮어쓰지 않는다", async () => {
  const s = server();
  const pc = device(withBooks("a"));
  await syncOnce("u1", pc.local, s.remote("u1"));
  const phone = device();
  const base = s.remote("u1");
  let first = true;
  await syncOnce("u1", phone.local, {
    ...base,
    load: async () => {
      const row = await base.load();
      if (first) phone.edit(withBooks("late"));
      first = false;
      return row;
    },
  });
  assert.deepEqual(ids(phone.data), ["a", "late"]);
  assert.deepEqual(ids(s.rows.get("u1")!.data), ["a", "late"]);
});

test("동기화: 로그아웃(중단)된 뒤에는 저장소를 건드리지 않는다", async () => {
  const s = server();
  const pc = device(withBooks("a"));
  await syncOnce("u1", pc.local, s.remote("u1"));
  const phone = device();
  await syncOnce("u1", phone.local, s.remote("u1"), () => false);
  assert.deepEqual(ids(phone.data), []);
});

test("비교값은 키 순서와 상관없다", () => {
  const a = withBooks("a");
  const b = { quotes: [], books: [{ createdAt: "2026-01-01", title: "a", id: "a" }], categories: a.categories, categoriesVersion: a.categoriesVersion, version: 1 } as ArchiveData;
  assert.equal(hashArchive(a), hashArchive(b));
});
