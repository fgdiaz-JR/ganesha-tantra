alter table public.course_lessons
  add column if not exists video_path text,
  add column if not exists video_name text,
  add column if not exists guide_path text,
  add column if not exists guide_name text;

insert into storage.buckets (id, name, public)
values ('course-materials', 'course-materials', false)
on conflict (id) do update set public = false;

drop policy if exists "course materials storage read" on storage.objects;
drop policy if exists "course materials storage upload" on storage.objects;
drop policy if exists "course materials storage update" on storage.objects;
drop policy if exists "course materials storage delete" on storage.objects;

create policy "course materials storage read"
on storage.objects for select to authenticated
using (
  bucket_id = 'course-materials'
  and exists (
    select 1
    from public.course_lessons l
    join public.courses c on c.id = l.course_id
    where c.id::text = (storage.foldername(name))[1]
      and (c.status = 'publicado' or public.is_moderator())
  )
);

create policy "course materials storage upload"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'course-materials'
  and public.is_moderator()
  and exists (
    select 1
    from public.course_lessons l
    join public.courses c on c.id = l.course_id
    where c.id::text = (storage.foldername(name))[1]
  )
);

create policy "course materials storage update"
on storage.objects for update to authenticated
using (bucket_id = 'course-materials' and public.is_moderator())
with check (bucket_id = 'course-materials' and public.is_moderator());

create policy "course materials storage delete"
on storage.objects for delete to authenticated
using (bucket_id = 'course-materials' and public.is_moderator());
