create table if not exists public.jobs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  company text not null,
  role text not null,
  link text not null default '',
  status text not null default 'Saved' check (status in ('Saved','Applied','Interview','Offer','Rejected')),
  next_date date,
  created_at timestamptz not null default now()
);
alter table public.jobs enable row level security;
drop policy if exists "own jobs" on public.jobs;
create policy "own jobs" on public.jobs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.jobs to authenticated;
notify pgrst, 'reload schema';
