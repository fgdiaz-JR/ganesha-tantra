create table public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 180),
  mime_type text not null check (mime_type in ('image/png', 'image/jpeg', 'image/webp', 'application/pdf')),
  size_bytes integer not null check (size_bytes between 1 and 5242880),
  created_at timestamptz not null default now()
);

alter table public.message_attachments enable row level security;

create policy "message attachments participants read"
on public.message_attachments for select
using (
  exists (
    select 1
    from public.messages m
    join public.conversations c on c.id = m.conversation_id
    join public.requests r on r.id = c.request_id
    where m.id = message_id
      and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
  )
);

create policy "message attachments participants insert"
on public.message_attachments for insert
with check (
  exists (
    select 1
    from public.messages m
    join public.conversations c on c.id = m.conversation_id
    join public.requests r on r.id = c.request_id
    where m.id = message_id
      and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
  )
);

create policy "message attachments participants delete"
on public.message_attachments for delete
using (
  exists (
    select 1
    from public.messages m
    join public.conversations c on c.id = m.conversation_id
    join public.requests r on r.id = c.request_id
    where m.id = message_id
      and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
  )
);

create policy "messages participants delete"
on public.messages for delete
using (
  exists (
    select 1
    from public.conversations c
    join public.requests r on r.id = c.request_id
    where c.id = conversation_id
      and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
  )
);

insert into storage.buckets (id, name, public)
values ('message-attachments', 'message-attachments', false)
on conflict (id) do update set public = false;

create policy "message attachments storage read"
on storage.objects for select to authenticated
using (
  bucket_id = 'message-attachments'
  and exists (
    select 1
    from public.conversations c
    join public.requests r on r.id = c.request_id
    where c.id::text = (storage.foldername(name))[1]
      and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
  )
);

create policy "message attachments storage upload"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'message-attachments'
  and exists (
    select 1
    from public.conversations c
    join public.requests r on r.id = c.request_id
    where c.id::text = (storage.foldername(name))[1]
      and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
  )
);

create policy "message attachments storage delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'message-attachments'
  and exists (
    select 1
    from public.conversations c
    join public.requests r on r.id = c.request_id
    where c.id::text = (storage.foldername(name))[1]
      and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
  )
);
