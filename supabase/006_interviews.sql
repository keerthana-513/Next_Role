create table if not exists public.interviews (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null,
  score int not null,
  feedback text not null,
  created_at timestamptz not null default now()
);
alter table public.interviews enable row level security;
drop policy if exists "own interviews" on public.interviews;
create policy "own interviews" on public.interviews for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert on public.interviews to authenticated;
notify pgrst, 'reload schema';
