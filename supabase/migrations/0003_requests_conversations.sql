create policy "conversations participants insert"
on public.conversations
for insert
with check (
  exists (
    select 1
    from public.requests r
    where r.id = request_id
      and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
      and r.status = 'aceptada'
  )
);

create policy "conversations participants update"
on public.conversations
for update
using (
  exists (
    select 1
    from public.requests r
    where r.id = request_id
      and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.requests r
    where r.id = request_id
      and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
  )
);

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'requests') then
    alter publication supabase_realtime add table public.requests;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversations') then
    alter publication supabase_realtime add table public.conversations;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
end
$$;
