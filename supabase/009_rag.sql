create extension if not exists vector with schema extensions;
create table if not exists public.chunks (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source text not null,
  content text not null,
  embedding extensions.vector(768) not null
);
alter table public.chunks enable row level security;
drop policy if exists "own chunks" on public.chunks;
create policy "own chunks" on public.chunks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, delete on public.chunks to authenticated;

create or replace function public.match_chunks(query extensions.vector(768), total int default 4)
returns table (source text, content text, similarity float)
language sql stable set search_path = public, extensions as $$
  select source, content, 1 - (embedding <=> query) from public.chunks
  where user_id = (select auth.uid()) order by embedding <=> query limit total
$$;
notify pgrst, 'reload schema';
