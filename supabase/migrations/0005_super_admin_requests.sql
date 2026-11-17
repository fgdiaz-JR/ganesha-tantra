alter type public.app_role add value if not exists 'super';
create type public.admin_request_status as enum ('pendiente', 'aceptada', 'rechazada', 'expirada');

create table public.admin_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  requested_role public.app_role not null default 'moderador',
  status public.admin_request_status not null default 'pendiente',
  requested_at timestamptz not null default now(),
  confirmed_at timestamptz,
  expires_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz
);

alter table public.admin_requests enable row level security;

create or replace function public.is_super()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'super' and not is_suspended); $$;

create or replace function public.is_moderator()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role in ('moderador', 'super') and not is_suspended); $$;

create policy "admin requests requester read"
on public.admin_requests for select
using (user_id = auth.uid() or public.is_super());

create policy "admin requests super update"
on public.admin_requests for update
using (public.is_super())
with check (public.is_super());

create policy "profiles super update"
on public.profiles for update
using (public.is_super())
with check (public.is_super());

create or replace function public.protect_profile_role_changes()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if old.role is distinct from new.role and not public.is_super() then
    raise exception 'Solo un usuario super puede cambiar roles';
  end if;
  return new;
end;
$$;

create trigger protect_profile_role_changes
before update on public.profiles
for each row execute procedure public.protect_profile_role_changes();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, public_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'public_name', ''), 'Nueva persona'));
  if coalesce((new.raw_user_meta_data ->> 'request_admin')::boolean, false) then
    insert into public.admin_requests (user_id, requested_role)
    values (new.id, 'moderador')
    on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;

create or replace function public.handle_user_email_confirmed()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if old.confirmed_at is null and new.confirmed_at is not null then
    update public.admin_requests
    set confirmed_at = new.confirmed_at,
        expires_at = new.confirmed_at + interval '5 minutes'
    where user_id = new.id
      and status = 'pendiente';
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_confirmed on auth.users;
create trigger on_auth_user_email_confirmed
after update of confirmed_at on auth.users
for each row execute procedure public.handle_user_email_confirmed();

create or replace function public.expire_admin_requests()
returns void language sql security definer set search_path = public
as $$
  update public.admin_requests
  set status = 'expirada', reviewed_at = now()
  where status = 'pendiente'
    and expires_at is not null
    and expires_at <= now();
$$;

create or replace function public.approve_admin_request(request_id uuid)
returns boolean language plpgsql security definer set search_path = public
as $$
declare request_row public.admin_requests;
begin
  if not public.is_super() then raise exception 'Solo un usuario super puede aprobar solicitudes'; end if;
  perform public.expire_admin_requests();
  select * into request_row from public.admin_requests where id = request_id for update;
  if request_row.status <> 'pendiente' or request_row.expires_at is null or request_row.expires_at <= now() then
    return false;
  end if;
  update public.admin_requests set status = 'aceptada', reviewed_by = auth.uid(), reviewed_at = now() where id = request_id;
  update public.profiles set role = request_row.requested_role, updated_at = now() where id = request_row.user_id;
  insert into public.audit_logs (moderator_id, action, target_type, target_id, reason) values (auth.uid(), 'aprobar_solicitud_admin', 'profile', request_row.user_id, 'Solicitud aprobada por Super');
  return true;
end;
$$;

create or replace function public.reject_admin_request(request_id uuid, rejection_reason text default null)
returns boolean language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_super() then raise exception 'Solo un usuario super puede rechazar solicitudes'; end if;
  perform public.expire_admin_requests();
  update public.admin_requests
  set status = 'rechazada', reviewed_by = auth.uid(), reviewed_at = now()
  where id = request_id and status = 'pendiente';
  if not found then return false; end if;
  insert into public.audit_logs (moderator_id, action, target_type, target_id, reason)
  select auth.uid(), 'rechazar_solicitud_admin', 'profile', user_id, rejection_reason
  from public.admin_requests where id = request_id;
  return true;
end;
$$;

