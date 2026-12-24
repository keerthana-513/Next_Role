-- Run once in the Supabase SQL editor
create table public.chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);
create table public.messages (
  id bigint generated always as identity primary key,
  chat_id uuid not null references public.chats (id) on delete cascade,
  role text not null check (role in ('user', 'model')),
  content text not null
);
alter table public.chats enable row level security;
alter table public.messages enable row level security;
create policy "own chats" on public.chats for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own messages" on public.messages for all to authenticated
  using (exists (select 1 from public.chats c where c.id = chat_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.chats c where c.id = chat_id and c.user_id = (select auth.uid())));
notify pgrst, 'reload schema';
grant select, insert, update, delete on public.chats, public.messages to authenticated;
