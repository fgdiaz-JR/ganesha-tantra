create extension if not exists "pgcrypto";

create type public.app_role as enum ('ciudadano', 'moderador');
create type public.theme_preference as enum ('light', 'dark');
create type public.skill_status as enum ('activa', 'oculta');
create type public.service_status as enum ('borrador', 'activo', 'pausado', 'cerrado');
create type public.request_status as enum ('pendiente', 'aceptada', 'rechazada', 'cancelada', 'completada');
create type public.conversation_status as enum ('activa', 'archivada', 'cerrada');
create type public.report_status as enum ('pendiente', 'resuelto', 'descartado');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'ciudadano',
  public_name text not null check (char_length(public_name) between 2 and 80),
  bio text check (char_length(bio) <= 280),
  location text check (char_length(location) <= 120),
  availability text check (char_length(availability) <= 120),
  experience text check (char_length(experience) <= 800),
  portfolio_url text,
  avatar_path text,
  theme_preference public.theme_preference not null default 'light',
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 40),
  status public.skill_status not null default 'activa',
  created_at timestamptz not null default now(),
  unique (profile_id, title)
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete restrict,
  title text not null check (char_length(title) between 2 and 50),
  description text not null check (char_length(description) between 10 and 400),
  category text not null check (char_length(category) between 2 and 80),
  modality text not null check (modality in ('virtual', 'presencial', 'hibrida')),
  location text check (char_length(location) <= 120),
  availability text check (char_length(availability) <= 120),
  duration text check (char_length(duration) <= 120),
  barter_terms text not null check (char_length(barter_terms) between 2 and 280),
  status public.service_status not null default 'borrador',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.service_images (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  storage_path text not null,
  sort_order smallint not null default 0 check (sort_order between 0 and 2),
  unique (service_id, sort_order)
);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  message text not null check (char_length(message) between 1 and 1000),
  status public.request_status not null default 'pendiente',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sender_id <> receiver_id)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.requests(id) on delete cascade,
  status public.conversation_status not null default 'activa',
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  attachment_path text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  review text check (char_length(review) <= 250),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (request_id, author_id),
  check (author_id <> target_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('profile', 'service', 'message', 'rating')),
  target_id uuid not null,
  reason text not null check (char_length(reason) between 2 and 120),
  details text check (char_length(details) <= 1000),
  status public.report_status not null default 'pendiente',
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  moderator_id uuid not null references public.profiles(id) on delete restrict,
  action text not null,
  target_type text not null,
  target_id uuid,
  reason text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, public_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'public_name', ''), 'Nueva persona'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.is_moderator()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'moderador' and not is_suspended); $$;

create view public.public_profiles as
select id, public_name, bio, location, availability, experience, portfolio_url, avatar_path, created_at
from public.profiles
where not is_suspended;

grant select on public.public_profiles to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.skills enable row level security;
alter table public.services enable row level security;
alter table public.service_images enable row level security;
alter table public.requests enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.ratings enable row level security;
alter table public.reports enable row level security;
alter table public.audit_logs enable row level security;

create policy "profiles own read" on public.profiles for select using (auth.uid() = id or public.is_moderator());
create policy "profiles own insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles own update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "skills public read active" on public.skills for select using (status = 'activa' or profile_id = auth.uid() or public.is_moderator());
create policy "skills own insert" on public.skills for insert with check (profile_id = auth.uid());
create policy "skills own update" on public.skills for update using (profile_id = auth.uid() or public.is_moderator());
create policy "skills own delete" on public.skills for delete using (profile_id = auth.uid() or public.is_moderator());
create policy "services public read active" on public.services for select using (status = 'activo' or owner_id = auth.uid() or public.is_moderator());
create policy "services own insert" on public.services for insert with check (owner_id = auth.uid());
create policy "services own update" on public.services for update using (owner_id = auth.uid() or public.is_moderator());
create policy "services own delete" on public.services for delete using (owner_id = auth.uid() or public.is_moderator());
create policy "service images public read" on public.service_images for select using (exists (select 1 from public.services s where s.id = service_id and (s.status = 'activo' or s.owner_id = auth.uid() or public.is_moderator())));
create policy "service images owner write" on public.service_images for all using (exists (select 1 from public.services s where s.id = service_id and (s.owner_id = auth.uid() or public.is_moderator()))) with check (exists (select 1 from public.services s where s.id = service_id and (s.owner_id = auth.uid() or public.is_moderator())));
create policy "requests participants read" on public.requests for select using (sender_id = auth.uid() or receiver_id = auth.uid() or public.is_moderator());
create policy "requests sender insert" on public.requests for insert with check (sender_id = auth.uid());
create policy "requests participants update" on public.requests for update using (sender_id = auth.uid() or receiver_id = auth.uid() or public.is_moderator());
create policy "conversations participants read" on public.conversations for select using (exists (select 1 from public.requests r where r.id = request_id and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())) or public.is_moderator());
create policy "messages participants read" on public.messages for select using (exists (select 1 from public.conversations c join public.requests r on r.id = c.request_id where c.id = conversation_id and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())) or public.is_moderator());
create policy "messages participants insert" on public.messages for insert with check (sender_id = auth.uid() and exists (select 1 from public.conversations c join public.requests r on r.id = c.request_id where c.id = conversation_id and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())));
create policy "ratings participants read" on public.ratings for select using (author_id = auth.uid() or target_id = auth.uid() or public.is_moderator());
create policy "ratings author insert" on public.ratings for insert with check (author_id = auth.uid());
create policy "ratings author update" on public.ratings for update using (author_id = auth.uid() or public.is_moderator());
create policy "reports own read" on public.reports for select using (reporter_id = auth.uid() or public.is_moderator());
create policy "reports citizen insert" on public.reports for insert with check (reporter_id = auth.uid());
create policy "reports moderator update" on public.reports for update using (public.is_moderator());
create policy "audit moderator read" on public.audit_logs for select using (public.is_moderator());
create policy "audit moderator insert" on public.audit_logs for insert with check (public.is_moderator() and moderator_id = auth.uid());

insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', true),
  ('service-images', 'service-images', true),
  ('private-documents', 'private-documents', false)
on conflict (id) do nothing;

create policy "avatars public read" on storage.objects for select
using (bucket_id = 'avatars');
create policy "avatars owner upload" on storage.objects for insert to authenticated
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars owner delete" on storage.objects for delete to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "service images public read" on storage.objects for select
using (bucket_id = 'service-images');
create policy "service images owner upload" on storage.objects for insert to authenticated
with check (bucket_id = 'service-images' and exists (
  select 1 from public.services s
  where s.id::text = (storage.foldername(name))[1] and (s.owner_id = auth.uid() or public.is_moderator())
));
create policy "private documents participants read" on storage.objects for select to authenticated
using (bucket_id = 'private-documents' and exists (
  select 1
  from public.conversations c
  join public.requests r on r.id = c.request_id
  where c.id::text = (storage.foldername(name))[1]
    and (r.sender_id = auth.uid() or r.receiver_id = auth.uid() or public.is_moderator())
));
create policy "private documents participants upload" on storage.objects for insert to authenticated
with check (bucket_id = 'private-documents' and exists (
  select 1
  from public.conversations c
  join public.requests r on r.id = c.request_id
  where c.id::text = (storage.foldername(name))[1]
    and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
));
