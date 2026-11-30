-- Opsional (FR-ADM-06): catatan perubahan yang dilakukan admin.
-- Jalankan hanya jika kamu ingin jejak audit tersimpan.

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb,
  created_at timestamptz not null default now()
);

alter table public.audit_log enable row level security;

drop policy if exists audit_log_admin_read on public.audit_log;
create policy audit_log_admin_read on public.audit_log
  for select using (public.is_admin());

drop policy if exists audit_log_admin_write on public.audit_log;
create policy audit_log_admin_write on public.audit_log
  for insert with check (public.is_admin());

create index if not exists audit_log_created_idx on public.audit_log (created_at desc);
