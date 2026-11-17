create or replace function public.enforce_active_service_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'activo'
    and (tg_op = 'INSERT' or old.status is distinct from 'activo' or old.owner_id is distinct from new.owner_id)
    and (
      select count(*)
      from public.services
      where owner_id = new.owner_id
        and status = 'activo'
        and id <> new.id
    ) >= 5
  then
    raise exception 'Cada persona puede tener como máximo 5 servicios activos';
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_service_limit on public.services;

create trigger enforce_service_limit
  before insert or update of owner_id, status on public.services
  for each row execute function public.enforce_active_service_limit();
