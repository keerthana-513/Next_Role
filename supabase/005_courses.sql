create table if not exists public.courses (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  skill text not null,
  data jsonb not null,
  completed_at timestamptz,
  primary key (user_id, skill)
);
alter table public.courses enable row level security;
drop policy if exists "own courses" on public.courses;
create policy "own courses" on public.courses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.courses to authenticated;
notify pgrst, 'reload schema';
