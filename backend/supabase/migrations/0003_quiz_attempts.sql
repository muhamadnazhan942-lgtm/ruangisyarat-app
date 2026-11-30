-- M4: catatan percobaan kuis.
-- Idempoten: aman dijalankan ulang.

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id uuid not null references public.material_items (id) on delete cascade,
  expected_symbol text not null,
  predicted_symbol text,
  confidence numeric(5, 4),
  passed boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.quiz_attempts enable row level security;

drop policy if exists quiz_attempts_owner_read on public.quiz_attempts;
create policy quiz_attempts_owner_read on public.quiz_attempts
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists quiz_attempts_owner_write on public.quiz_attempts;
create policy quiz_attempts_owner_write on public.quiz_attempts
  for insert with check (auth.uid() = user_id);

create index if not exists quiz_attempts_user_idx on public.quiz_attempts (user_id, created_at desc);
