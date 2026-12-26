-- Quiz answers and course completion are handled by the backend only
create table if not exists public.course_keys (
  user_id uuid not null references auth.users (id) on delete cascade,
  skill text not null,
  answers jsonb not null,
  primary key (user_id, skill)
);
alter table public.course_keys enable row level security;
revoke all on public.course_keys from anon, authenticated;
grant select, insert, update on public.course_keys to service_role;
grant select, insert, update on public.courses to service_role;

-- move answers out of old courses
insert into public.course_keys (user_id, skill, answers)
select user_id, skill, (select jsonb_agg((q->>'answer')::int order by n)
  from jsonb_array_elements(data->'quiz') with ordinality as t(q, n))
from public.courses where data->'quiz'->0 ? 'answer'
on conflict do nothing;

update public.courses set data = jsonb_set(data, '{quiz}', (select jsonb_agg(q - 'answer' order by n)
  from jsonb_array_elements(data->'quiz') with ordinality as t(q, n)))
where data->'quiz'->0 ? 'answer';

revoke insert, update on public.courses from anon, authenticated;
notify pgrst, 'reload schema';
