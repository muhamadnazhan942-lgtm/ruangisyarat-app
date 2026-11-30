-- Guard peran hanya berlaku untuk request dari aplikasi (role authenticated),
-- bukan untuk sesi pemilik database seperti SQL Editor.

create or replace function public.guard_profile_write()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role') then
    new.updated_at := now();
    return new;
  end if;

  if auth.uid() = old.id and not public.is_admin() then
    if new.role is distinct from old.role or new.status is distinct from old.status then
      raise exception 'Perubahan peran dan status hanya boleh dilakukan admin.';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;
