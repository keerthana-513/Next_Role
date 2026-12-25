-- Run once in the Supabase SQL editor, after 007
alter table public.jobs add column if not exists approved_at timestamptz;
alter table public.jobs add column if not exists applied_at timestamptz;
alter table public.jobs add column if not exists proof text;
alter table public.jobs add column if not exists proof_file text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proofs', 'proofs', false, 5242880, array['image/png','image/jpeg','application/pdf'])
on conflict (id) do nothing;

drop policy if exists "own proofs" on storage.objects;
create policy "own proofs" on storage.objects for all to authenticated
  using (bucket_id = 'proofs' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = (select auth.uid())::text);
notify pgrst, 'reload schema';
