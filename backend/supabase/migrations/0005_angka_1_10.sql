-- Pisahkan materi angka dari huruf: simbol 1–10 (bukan 0–9), judul disesuaikan.
-- Catatan: menghapus simbol lama ikut menghapus progres pada simbol itu (cascade).

update public.materials
set title = 'Angka 1–10',
    description = 'Sepuluh bentuk tangan untuk angka 1 sampai 10.',
    updated_at = now()
where slug = 'angka-sibi';

delete from public.material_items
where material_id = (select id from public.materials where slug = 'angka-sibi');

insert into public.material_items (material_id, symbol, hint, position)
select m.id, v.symbol, v.hint, v.position
from public.materials m
cross join (values
  ('1',  'Telunjuk diluruskan tegak, jari lain mengepal.', 1),
  ('2',  'Telunjuk dan jari tengah terbuka membentuk V.', 2),
  ('3',  'Ibu jari, telunjuk, dan jari tengah terbuka.', 3),
  ('4',  'Empat jari terbuka, ibu jari dilipat ke telapak.', 4),
  ('5',  'Kelima jari terbuka lebar.', 5),
  ('6',  'Ibu jari dan kelingking terbuka, jari lain mengepal.', 6),
  ('7',  'Ibu jari, telunjuk, dan jari tengah dirapatkan.', 7),
  ('8',  'Ibu jari dan telunjuk membuka sudut lebar.', 8),
  ('9',  'Telunjuk dan ibu jari melengkung hampir menyentuh.', 9),
  ('10', 'Tangan mengepal, lalu digerakkan naik-turun.', 10)
) as v(symbol, hint, position)
where m.slug = 'angka-sibi'
on conflict (material_id, symbol) do nothing;
