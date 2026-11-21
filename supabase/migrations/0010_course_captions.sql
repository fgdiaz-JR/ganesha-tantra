alter table public.course_lessons
  add column if not exists captions_path text,
  add column if not exists captions_name text;
