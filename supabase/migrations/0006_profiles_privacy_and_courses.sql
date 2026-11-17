revoke select on public.public_profiles from anon;
grant select on public.public_profiles to authenticated;

create type public.course_status as enum ('borrador', 'publicado', 'archivado');

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete restrict,
  title text not null check (char_length(title) between 2 and 120),
  description text not null check (char_length(description) between 10 and 1000),
  status public.course_status not null default 'borrador',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.course_lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  content text not null check (char_length(content) between 10 and 5000),
  sort_order smallint not null check (sort_order >= 0),
  unique (course_id, sort_order)
);

create table public.course_enrollments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  unique (course_id, user_id)
);

create table public.course_progress (
  enrollment_id uuid primary key references public.course_enrollments(id) on delete cascade,
  completed_lessons smallint not null default 0 check (completed_lessons >= 0),
  updated_at timestamptz not null default now()
);

alter table public.courses enable row level security;
alter table public.course_lessons enable row level security;
alter table public.course_enrollments enable row level security;
alter table public.course_progress enable row level security;

create policy "published courses read"
on public.courses for select
using (status = 'publicado' or creator_id = auth.uid() or public.is_moderator());

create policy "moderator courses insert"
on public.courses for insert to authenticated
with check (public.is_moderator() and creator_id = auth.uid());

create policy "moderator courses update"
on public.courses for update
using (creator_id = auth.uid() or public.is_moderator())
with check (creator_id = auth.uid() or public.is_moderator());

create policy "moderator courses delete"
on public.courses for delete
using (creator_id = auth.uid() or public.is_moderator());

create policy "published lessons read"
on public.course_lessons for select
using (exists (
  select 1 from public.courses c
  where c.id = course_id
    and (c.status = 'publicado' or c.creator_id = auth.uid() or public.is_moderator())
));

create policy "moderator lessons write"
on public.course_lessons for all
using (exists (
  select 1 from public.courses c
  where c.id = course_id and (c.creator_id = auth.uid() or public.is_moderator())
))
with check (exists (
  select 1 from public.courses c
  where c.id = course_id and (c.creator_id = auth.uid() or public.is_moderator())
));

create policy "enrollments own read"
on public.course_enrollments for select
using (user_id = auth.uid() or public.is_moderator());

create policy "enrollments own insert"
on public.course_enrollments for insert
with check (
  user_id = auth.uid()
  and exists (select 1 from public.courses c where c.id = course_id and c.status = 'publicado')
);

create policy "enrollments own update"
on public.course_enrollments for update
using (user_id = auth.uid() or public.is_moderator())
with check (user_id = auth.uid() or public.is_moderator());

create policy "progress own read"
on public.course_progress for select
using (exists (
  select 1 from public.course_enrollments e
  where e.id = enrollment_id and (e.user_id = auth.uid() or public.is_moderator())
));

create policy "progress own write"
on public.course_progress for insert
with check (exists (
  select 1 from public.course_enrollments e
  where e.id = enrollment_id and e.user_id = auth.uid()
));

create policy "progress own update"
on public.course_progress for update
using (exists (
  select 1 from public.course_enrollments e
  where e.id = enrollment_id and e.user_id = auth.uid()
))
with check (exists (
  select 1 from public.course_enrollments e
  where e.id = enrollment_id and e.user_id = auth.uid()
));
