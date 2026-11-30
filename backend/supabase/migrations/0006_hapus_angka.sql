-- Menghapus fitur angka sepenuhnya.
-- materials -> material_items -> progress/quiz_attempts ikut terhapus lewat cascade.

delete from public.materials where slug = 'angka-sibi';

-- Opsional: bersihkan sisa uji coba. Hapus tanda -- untuk menjalankan.
-- delete from public.materials where slug = 'materi-uji-coba';
-- delete from auth.users where email = 'uji.1795969744181@gmail.com';
-- delete from auth.users where is_anonymous = true;
