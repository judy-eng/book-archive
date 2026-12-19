// Supabase 연결. 주소와 publishable key는 브라우저에 공개되는 값이고, 데이터는 DB의 행 수준 보안이 지킨다.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** 비밀 키를 잘못 넣은 경우에는 로그인 기능을 아예 끈다 */
export const loginEnabled = /^https?:\/\//.test(url) && key.startsWith("sb_publishable_");

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!loginEnabled) throw new Error("login-disabled");
  return (client ??= createClient(url, key));
}
