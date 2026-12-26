-- Run once after 008: the database enforces approval and proof
create or replace function public.check_job_approval() returns trigger
language plpgsql set search_path = '' as $$
declare
  has_proof boolean := coalesce(btrim(new.proof), '') <> '' or new.proof_file is not null;
  old_status text := 'Saved';
  old_approved timestamptz;
  adds_proof boolean := new.applied_at is not null or has_proof;
begin
  if tg_op = 'UPDATE' then
    old_status := old.status;
    old_approved := old.approved_at;
    adds_proof := (new.applied_at, new.proof, new.proof_file) is distinct from (old.applied_at, old.proof, old.proof_file);
  end if;
  if adds_proof and old_approved is null then
    raise exception 'Approve the application before saving proof';
  end if;
  if new.status in ('Applied', 'Interview', 'Offer')
     and (old_status in ('Saved', 'Rejected') or (adds_proof and old_approved is not null))
     and (old_approved is null or new.approved_at is null or new.applied_at is null or not has_proof) then
    raise exception 'Approval and proof are needed first';
  end if;
  return new;
end $$;

drop trigger if exists job_approval on public.jobs;
create trigger job_approval before insert or update on public.jobs
  for each row execute function public.check_job_approval();
