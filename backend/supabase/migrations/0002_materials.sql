-- M2: materi, butir simbol, dan progres per pengguna.
-- Idempoten: aman dijalankan ulang.

create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null default 'alphabet' check (category in ('alphabet', 'number', 'greeting')),
  level text not null default 'dasar' check (level in ('dasar', 'menengah', 'lanjut')),
  description text,
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'archived')),
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.material_items (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.materials (id) on delete cascade,
  symbol text not null,
  hint text,
  position int not null default 0,
  unique (material_id, symbol)
);

create table if not exists public.progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id uuid not null references public.material_items (id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started', 'practicing', 'mastered')),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.materials enable row level security;
alter table public.material_items enable row level security;
alter table public.progress enable row level security;

drop policy if exists materials_read_published on public.materials;
create policy materials_read_published on public.materials
  for select using (status = 'published' or public.is_admin());

drop policy if exists materials_admin_write on public.materials;
create policy materials_admin_write on public.materials
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists material_items_read on public.material_items;
create policy material_items_read on public.material_items
  for select using (
    exists (
      select 1 from public.materials m
      where m.id = material_id and (m.status = 'published' or public.is_admin())
    )
  );

drop policy if exists material_items_admin_write on public.material_items;
create policy material_items_admin_write on public.material_items
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists progress_owner_read on public.progress;
create policy progress_owner_read on public.progress
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists progress_owner_write on public.progress;
create policy progress_owner_write on public.progress
  for insert with check (auth.uid() = user_id);

drop policy if exists progress_owner_update on public.progress;
create policy progress_owner_update on public.progress
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists material_items_material_idx on public.material_items (material_id, position);
create index if not exists progress_user_idx on public.progress (user_id);

insert into public.materials (slug, title, category, level, description, status, position)
values
  ('alfabet-sibi', 'Alfabet SIBI A–Z', 'alphabet', 'dasar', 'Dua puluh enam bentuk tangan dasar, dari A sampai Z.', 'published', 1),
  ('angka-sibi', 'Angka 0–9', 'number', 'dasar', 'Sepuluh bentuk tangan untuk angka.', 'published', 2)
on conflict (slug) do nothing;

with huruf(symbol, hint, position) as (
  values
    ('A', 'Tangan mengepal, ibu jari menempel di sisi telunjuk.', 1),
    ('B', 'Empat jari rapat tegak, ibu jari dilipat ke telapak.', 2),
    ('C', 'Jari dan ibu jari melengkung membentuk huruf C.', 3),
    ('D', 'Telunjuk tegak, jari lain melengkung menyentuh ibu jari.', 4),
    ('E', 'Ujung jari dilipat menyentuh ibu jari.', 5),
    ('F', 'Ibu jari dan telunjuk membentuk lingkaran, tiga jari tegak.', 6),
    ('G', 'Telunjuk dan ibu jari sejajar menunjuk ke depan.', 7),
    ('H', 'Telunjuk dan jari tengah rapat menunjuk ke samping.', 8),
    ('I', 'Jari kelingking tegak, jari lain mengepal.', 9),
    ('J', 'Kelingking tegak lalu digerakkan melengkung seperti J.', 10),
    ('K', 'Telunjuk dan jari tengah terbuka membentuk V, ibu jari di antaranya.', 11),
    ('L', 'Telunjuk tegak dan ibu jari mendatar membentuk sudut.', 12),
    ('M', 'Tiga jari dilipat menutupi ibu jari.', 13),
    ('N', 'Dua jari dilipat menutupi ibu jari.', 14),
    ('O', 'Semua ujung jari menyentuh ibu jari membentuk lingkaran.', 15),
    ('P', 'Seperti K namun telunjuk mengarah ke bawah.', 16),
    ('Q', 'Telunjuk dan ibu jari menunjuk ke bawah.', 17),
    ('R', 'Telunjuk dan jari tengah menyilang.', 18),
    ('S', 'Tangan mengepal dengan ibu jari menutup jari lain.', 19),
    ('T', 'Ibu jari terselip di antara telunjuk dan jari tengah.', 20),
    ('U', 'Telunjuk dan jari tengah rapat tegak.', 21),
    ('V', 'Telunjuk dan jari tengah terbuka membentuk V.', 22),
    ('W', 'Telunjuk, jari tengah, dan jari manis terbuka.', 23),
    ('X', 'Telunjuk ditekuk seperti kait.', 24),
    ('Y', 'Ibu jari dan kelingking terbuka, jari lain mengepal.', 25),
    ('Z', 'Telunjuk mengarah ke depan lalu digerakkan membentuk Z.', 26)
)
insert into public.material_items (material_id, symbol, hint, position)
select m.id, huruf.symbol, huruf.hint, huruf.position
from public.materials m
cross join huruf
where m.slug = 'alfabet-sibi'
on conflict (material_id, symbol) do nothing;

with angka(symbol, hint, position) as (
  values
    ('0', 'Ibu jari dan jari telunjuk membentuk lingkaran.', 1),
    ('1', 'Telunjuk tegak, jari lain mengepal.', 2),
    ('2', 'Telunjuk dan jari tengah terbuka membentuk V.', 3),
    ('3', 'Ibu jari, telunjuk, dan jari tengah terbuka.', 4),
    ('4', 'Empat jari terbuka, ibu jari dilipat.', 5),
    ('5', 'Lima jari terbuka lebar.', 6),
    ('6', 'Ibu jari dan kelingking terbuka.', 7),
    ('7', 'Ibu jari, telunjuk, dan jari tengah menyatu.', 8),
    ('8', 'Ibu jari dan telunjuk membentuk sudut terbuka.', 9),
    ('9', 'Telunjuk dan ibu jari membentuk huruf L.', 10)
)
insert into public.material_items (material_id, symbol, hint, position)
select m.id, angka.symbol, angka.hint, angka.position
from public.materials m
cross join angka
where m.slug = 'angka-sibi'
on conflict (material_id, symbol) do nothing;
