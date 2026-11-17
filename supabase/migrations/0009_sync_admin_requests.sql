create or replace function public.sync_admin_requests()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_super() then
    raise exception 'Solo un usuario super puede sincronizar solicitudes';
  end if;

  insert into public.admin_requests (
    user_id,
    requested_role,
    status,
    confirmed_at,
    expires_at
  )
  select
    u.id,
    'moderador',
    case
      when u.email_confirmed_at is not null
        and u.email_confirmed_at + interval '5 minutes' <= now()
        then 'expirada'::public.admin_request_status
      else 'pendiente'::public.admin_request_status
    end,
    u.email_confirmed_at,
    case
      when u.email_confirmed_at is not null
        then u.email_confirmed_at + interval '5 minutes'
      else null
    end
  from auth.users u
  where coalesce((u.raw_user_meta_data ->> 'request_admin')::boolean, false)
    and exists (select 1 from public.profiles p where p.id = u.id)
    and not exists (
      select 1
      from public.admin_requests ar
      where ar.user_id = u.id
    );
end;
$$;

revoke all on function public.sync_admin_requests() from public;
grant execute on function public.sync_admin_requests() to authenticated;
