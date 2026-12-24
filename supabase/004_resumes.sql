create table if not exists public.resumes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null,
  content text not null,
  primary key (user_id, role)
);
alter table public.resumes enable row level security;
drop policy if exists "own resumes" on public.resumes;
create policy "own resumes" on public.resumes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.resumes to authenticated;
notify pgrst, 'reload schema';
