"use client";

import { useState } from "react";
import {
  addCategory,
  clearArchive,
  deleteCategory,
  renameCategory,
  replaceArchive,
  useArchive,
  validateArchive,
} from "@/lib/store";
import { buildSampleArchive } from "@/lib/sample";

const btn = "rounded-lg border border-black/20 px-3 py-2 text-sm dark:border-white/25";
const field =
  "min-w-0 flex-1 rounded-lg border border-black/20 bg-transparent px-3 py-2 dark:border-white/25";

export default function Settings() {
  const archive = useArchive();
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [message, setMessage] = useState("");
  const [catError, setCatError] = useState("");

  if (!archive) return <p className="opacity-60">불러오는 중…</p>;
  const hasData = archive.quotes.length > 0 || archive.books.length > 0;

  function handleAdd() {
    if (!newName.trim()) return;
    addCategory(newName);
    setNewName("");
  }

  function handleRename(id: string) {
    const err = renameCategory(id, editName);
    setCatError(err ?? "");
    if (!err) setEditingId(null);
  }

  function handleDelete(id: string, name: string) {
    const count = archive!.quotes.filter((q) => q.categoryIds.includes(id)).length;
    const note = count > 0 ? ` 이 카테고리가 달린 문장 ${count}개에서 카테고리만 빠집니다.` : "";
    if (window.confirm(`"${name}" 카테고리를 삭제할까요?${note}`)) deleteCategory(id);
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify(archive, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pilsa-archive-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage("백업 파일을 저장했어요.");
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      return setMessage("백업 파일을 읽을 수 없어요.");
    }
    const data = validateArchive(parsed);
    if (!data) return setMessage("이 앱의 백업 파일이 아니에요. 불러오지 않았어요.");
    if (hasData && !window.confirm("현재 데이터가 파일의 내용으로 바뀝니다. 계속할까요?")) return;
    replaceArchive(data);
    setMessage(`불러왔어요. 문장 ${data.quotes.length}개.`);
  }

  function handleSample() {
    if (hasData && !window.confirm("현재 데이터가 샘플 데이터로 바뀝니다. 계속할까요?")) return;
    replaceArchive(buildSampleArchive());
    setMessage("샘플 데이터를 불러왔어요.");
  }

  function handleClear() {
    if (!window.confirm("모든 책, 문장, 카테고리를 삭제합니다. 되돌릴 수 없어요. 계속할까요?")) return;
    clearArchive();
    setMessage("전체 삭제했어요.");
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="font-medium">카테고리 관리</h2>
        <ul className="flex flex-col gap-2">
          {archive.categories.map((c) => (
            <li key={c.id} className="flex items-center gap-2">
              {editingId === c.id ? (
                <>
                  <input
                    className={field}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    aria-label="카테고리 새 이름"
                  />
                  <button className={btn} onClick={() => handleRename(c.id)}>
                    저장
                  </button>
                  <button className={btn} onClick={() => setEditingId(null)}>
                    취소
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1">{c.name}</span>
                  <button
                    className={btn}
                    onClick={() => {
                      setEditingId(c.id);
                      setEditName(c.name);
                      setCatError("");
                    }}
                  >
                    이름 변경
                  </button>
                  <button className={btn} onClick={() => handleDelete(c.id, c.name)}>
                    삭제
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
        {catError && (
          <p role="alert" className="text-red-600">
            {catError}
          </p>
        )}
        <div className="flex gap-2">
          <input
            className={field}
            placeholder="새 카테고리 이름"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            aria-label="새 카테고리 이름"
          />
          <button className={btn} onClick={handleAdd}>
            추가
          </button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">데이터 관리</h2>
        <p className="text-sm opacity-70">
          데이터는 이 브라우저에 저장돼요. 로그인하면 계정에도 저장되고, 여기서 바꾸거나 지운 내용도
          계정에 반영돼요. 로그인하지 않았다면 가끔 백업 파일을 저장해두세요.
        </p>
        <div className="flex flex-wrap gap-2">
          <button className={btn} onClick={handleExport}>
            백업 파일 저장
          </button>
          <label className={`${btn} cursor-pointer`}>
            백업 파일 불러오기
            <input type="file" accept="application/json,.json" className="sr-only" onChange={handleImport} />
          </label>
          <button className={btn} onClick={handleSample}>
            샘플 데이터 불러오기
          </button>
          <button className={`${btn} border-red-600/50 text-red-600`} onClick={handleClear}>
            전체 삭제
          </button>
        </div>
        {message && (
          <p role="status" className="text-sm">
            {message}
          </p>
        )}
      </section>
    </div>
  );
}
