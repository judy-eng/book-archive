"use client";

import { useState } from "react";
import { logout, syncNow, useAccount } from "@/lib/account";
import { loginEnabled, supabase } from "@/lib/supabase";

const field = "rounded-lg border border-black/20 bg-transparent px-3 py-2 dark:border-white/25";
const primary = "rounded-lg bg-foreground px-4 py-2 text-background disabled:opacity-50";
const secondary = "rounded-lg border border-black/20 px-4 py-2 text-sm dark:border-white/25";
const SYNC_TEXT = { idle: "저장 대기 중", syncing: "저장하는 중…", saved: "계정에 저장됐어요.", error: "계정에 저장하지 못했어요. 인터넷 연결을 확인해주세요." };

function explain(code: string | undefined): string {
  if (code === "invalid_credentials") return "이메일이나 비밀번호가 맞지 않아요.";
  if (code === "user_already_exists") return "이미 가입한 이메일이에요. 로그인해주세요.";
  if (code === "weak_password") return "비밀번호가 너무 쉬워요. 8자 이상으로 만들어주세요.";
  if (code === "email_not_confirmed") return "이메일 확인이 아직 안 됐어요.";
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit") return "시도가 너무 많아요. 잠시 뒤에 다시 해주세요.";
  return "지금은 처리할 수 없어요. 잠시 뒤에 다시 해주세요.";
}

export default function AccountPanel() {
  const account = useAccount();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  if (!loginEnabled) return <p className="opacity-70">로그인 기능이 아직 설정되지 않았어요.</p>;
  if (!account.ready) return <p className="opacity-60">불러오는 중…</p>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const credentials = { email: email.trim(), password };
    const { data, error } =
      mode === "login" ? await supabase().auth.signInWithPassword(credentials) : await supabase().auth.signUp(credentials);
    setBusy(false);
    if (error) return setMessage(explain(error.code));
    setPassword("");
    if (!data.session) setMessage("가입 확인 메일을 확인한 뒤 로그인해주세요.");
  }

  if (account.userId) {
    return (
      <div className="flex flex-col gap-4">
        <p className="break-all"><strong>{account.email}</strong> 로 로그인했어요.</p>
        <p role="status" className={`text-sm ${account.sync === "error" ? "text-red-600" : "opacity-70"}`}>{SYNC_TEXT[account.sync]}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondary} onClick={() => void syncNow()}>지금 맞추기</button>
          <button
            type="button"
            className={secondary}
            onClick={() => void logout(() => window.confirm("아직 계정에 저장하지 못한 내용이 있어요. 로그아웃하면 사라져요. 계속할까요?"))}
          >
            로그아웃
          </button>
        </div>
        <p className="text-sm opacity-60">로그아웃하면 이 브라우저에서는 기록이 지워지고, 다시 로그인하면 돌아와요.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex max-w-sm flex-col gap-3">
      <p className="text-sm opacity-70">로그인하면 다른 기기에서도 같은 기록을 볼 수 있어요. 지금 이 브라우저에 있는 기록은 계정에 합쳐져요.</p>
      <label className="flex flex-col gap-1 text-sm">
        이메일
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        비밀번호
        <input
          type="password"
          required
          minLength={mode === "signup" ? 8 : undefined}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={field}
        />
      </label>
      <button type="submit" disabled={busy} className={primary}>{busy ? "확인 중…" : mode === "login" ? "로그인" : "가입하기"}</button>
      {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
      <button
        type="button"
        className="self-start text-sm underline underline-offset-4"
        onClick={() => {
          setMode(mode === "login" ? "signup" : "login");
          setMessage("");
        }}
      >
        {mode === "login" ? "처음이면 가입하기" : "이미 계정이 있으면 로그인"}
      </button>
      <p className="text-xs opacity-50">비밀번호 찾기는 아직 없어요. 비밀번호를 꼭 기억해주세요.</p>
    </form>
  );
}
