-- 필사 아카이브: 계정마다 보관함 하나를 통째로 저장한다.
-- Supabase 대시보드 → SQL Editor에 전부 붙여넣고 Run.

create table public.archives (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  version integer not null default 1, -- 두 기기가 동시에 저장할 때 덮어쓰지 않도록 확인하는 번호
  updated_at timestamptz not null default now(),
  constraint archives_size check (pg_column_size(data) < 8000000)
);

-- 행 수준 보안: 로그인한 사람은 자기 행만 읽고 쓸 수 있다.
alter table public.archives enable row level security;

revoke all on table public.archives from anon, authenticated;
grant select, insert, update on table public.archives to authenticated;

create policy "내 보관함 읽기" on public.archives for select to authenticated using ((select auth.uid()) = user_id);
create policy "내 보관함 만들기" on public.archives for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "내 보관함 고치기" on public.archives for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
