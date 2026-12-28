create table if not exists public.important_dates (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  title text not null check (char_length(title) between 1 and 80),
  created_at timestamptz not null default now()
);
alter table public.important_dates enable row level security;
drop policy if exists "own dates" on public.important_dates;
create policy "own dates" on public.important_dates for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, delete on public.important_dates to authenticated;
notify pgrst, 'reload schema';
