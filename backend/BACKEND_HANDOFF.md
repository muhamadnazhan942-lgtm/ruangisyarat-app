# Catatan Serah Terima — Backend RuangIsyarat

Dokumen ini untuk tim backend yang melanjutkan proyek. Isinya kondisi nyata kode, bukan rencana.

## 1. Ringkasan

RuangIsyarat adalah aplikasi web belajar huruf SIBI. Pengguna memperagakan huruf di depan kamera; model berjalan di perangkat (MediaPipe HandLandmarker + MLP), bukan di server. Backend hanya menyimpan akun, materi, progres, dan percobaan kuis.

- Repo aplikasi: `C:\Users\HP\OneDrive\Documents\ruangisyarat-app`
- Stack: Next.js 15 (App Router) + React 19 + TypeScript, Supabase (Postgres, Auth, RLS)
- Tidak memakai Tailwind; gaya ada di `app/globals.css`
- PRD: `Web/ruangisyarat/PRD.md`

## 2. Menjalankan

```bash
npm install
cp .env.example .env.local   # isi kredensial
npm run dev                  # http://localhost:3000
npm run build && npm start   # produksi
npm run typecheck
```

Env berada di `backend/.env` (bukan di frontend). `frontend/next.config.ts` memuatnya otomatis:

```
NEXT_PUBLIC_SUPABASE_URL=https://qvoemwyslyerlowszgzd.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Di Vercel, variabel yang sama diisi lewat dashboard karena `../backend/.env` tidak ikut ter-deploy.

Jangan pernah menaruh `service_role` di env yang terekspos ke klien.

## 3. Basis data

Migrasi dijalankan manual lewat SQL Editor Supabase (di mesin ini tidak ada psql/CLI/Docker). Urutannya:

| Berkas | Isi |
|---|---|
| `0001_profiles.sql` | enum `user_role`, `user_status`; tabel `profiles`; RLS; trigger anti-naik-peran; trigger dari `auth.users` |
| `0002_materials.sql` | `materials`, `material_items`, `progress`, RLS, seed alfabet A–Z |
| `0003_quiz_attempts.sql` | `quiz_attempts` + RLS |
| `0004_audit_log.sql` | `audit_log` + policy admin |
| `0005_angka_1_10.sql` | pernah dipakai untuk mengubah materi angka menjadi 1–10 |
| `0006_hapus_angka.sql` | **menghapus materi angka sepenuhnya** |

Semua skrip idempoten (`if not exists`, `drop policy if exists`), aman dijalankan ulang.

### Tabel

| Tabel | Kunci | Catatan |
|---|---|---|
| `profiles` | `id` = `auth.users.id` | `role` (`user`/`admin`), `status` (`active`/`pending`/`inactive`), `full_name`, `email` |
| `materials` | `slug` unik | `status`: draft/review/published/archived |
| `material_items` | unik `(material_id, symbol)` | 26 huruf, `position` untuk urutan |
| `progress` | PK `(user_id, item_id)` | status: not_started/practicing/mastered |
| `quiz_attempts` | id | `expected_symbol`, `predicted_symbol`, `confidence`, `passed` |
| `audit_log` | id | pelaku, aksi, entitas, detail JSON |

### RLS (ringkas)

- `profiles`: pengguna baca/ubah barisnya sendiri; admin semua. Trigger menolak perubahan `role`/`status` oleh non-admin.
- `materials`/`material_items`: baca publik untuk status `published`; tulis hanya admin.
- `progress`: hanya baris milik sendiri; admin boleh membaca semua.
- `quiz_attempts`: insert/select milik sendiri; admin membaca semua.
- `audit_log`: baca dan tulis hanya admin.
- Helper SQL `is_admin()` dipakai di banyak policy.

## 4. Autentikasi

- Email + kata sandi lewat Supabase Auth. Pendaftaran email mandiri aktif; **konfirmasi email sedang dimatikan** agar mudah diuji.
- **Anonymous sign-in aktif**, dipakai tombol "Coba tanpa akun". Tamu tetap punya baris `profiles` sehingga progres tersimpan. Tamu dapat membuka `/masuk` untuk pindah ke akun email.
- `middleware.ts` menyegarkan sesi dan menjaga `/beranda`, `/abjad`, `/latihan`, `/kuis`, `/progres`, `/profil`, `/admin`.
- `lib/auth.ts`: `requireUser()` dan `requireAdmin()` (peran **dan** status `active`).
- Admin hanya bisa diakses akun berperan `admin`; pengguna biasa dialihkan ke `/beranda?denied=admin`.

## 5. API

Semua route memerlukan sesi kecuali disebut lain.

| Method | Rute | Keterangan |
|---|---|---|
| GET | `/api/materials` | daftar materi terbit |
| GET | `/api/materials/[slug]` | materi + simbol + status progres pengguna |
| POST | `/api/progress` | `{ itemId, status }` upsert progres |
| GET | `/api/quiz?count=10` | soal acak (dipilih di server route, dinilai di klien) |
| GET/POST | `/api/quiz-attempts` | riwayat & pencatatan percobaan |
| GET | `/api/me/summary` | rekap 7 hari, rentetan, per kategori |
| GET | `/api/admin/reports/export` | CSV pengguna (admin) |

Bentuk galat seragam: `{ error: { code, message } }`. Kode status: 200/201, 400, 401, 403 (lewat redirect halaman), 404.

## 6. Pengenalan isyarat (sisi klien)

- MediaPipe `hand_landmarker.task` + WASM disajikan lokal dari `public/model` dan `public/wasm`.
- `public/model/mlp.json`: bobot MLP 63→128→64→**26 kelas huruf** + scaler.
- Alur: kamera → 21 landmark → 63 fitur → MLP → label + keyakinan; stabil 0,8 detik dan ambang 0,75 sebelum dinyatakan cocok.
- Akurasi terukur pada 520 sampel (20/huruf): **96,2%** memakai modul TS yang benar-benar dikirim ke browser.
- Materi angka **sudah dihapus**; kamera hanya untuk huruf.

Melatih ulang:

```bash
python scripts/train_model.py --data <folder data/landmarks>   # default 26 huruf
python scripts/generate_assets.py --data <folder> --no-svg --image-ext png
```

Dataset asal: `sid220/asl-now-fingerspelling` (HuggingFace, lisensi MIT). Skrip unduh ada di proyek capstone (`ml_work/download_data.py`).

## 7. Batasan yang perlu diketahui

1. **Skor kuis ditentukan klien.** `POST /api/quiz-attempts` menerima `passed` dari browser tanpa verifikasi. Ini celah utama bila data dipakai untuk penilaian serius.
2. **Belum ada rate limit** pada auth maupun API.
3. **Aset besar di repo**: `public/wasm` ±28 MB dan `public/model` ±7,5 MB. Sebaiknya pindah ke storage/CDN.
4. **Tidak ada pagination**: halaman admin membaca hingga 500 baris sekaligus.
5. **Tidak ada email transaksional** (template reset memakai default Supabase).
6. **Audit hanya bisa dibaca lewat UI**; belum ada API.
7. `progress` hanya menyimpan status terakhir, bukan riwayat; grafik harian berasal dari `quiz_attempts`.

## 8. Backlog yang disarankan

**P0**

- Sesi kuis di server (`quiz_sessions`, `quiz_session_items`) dan penilaian di server.
- Rate limit + captcha ringan pada pendaftaran dan endpoint POST.
- Pindahkan model/WASM/gambar ke Supabase Storage.
- Bersihkan akun anonim kedaluwarsa (TTL + job harian).
- Halaman RLS test otomatis.

**P1**

- Tabel `progress_events` untuk analitik harian yang sesungguhnya.
- Pagination + pencarian server-side untuk admin.
- API admin (`/api/admin/users`, `/api/admin/materials`) menggantikan query langsung dari komponen.
- API baca audit dengan filter.
- Validasi payload terpusat (zod) dan `/api/health`.

**P2**

- Model angka (butuh dataset + perekam landmark).
- Notifikasi email untuk rentetan harian.
- Peran pengajar dan kelas.
- Ekspor laporan terjadwal.
- Versioning materi.

## 9. Akun dan pembersihan

Akun admin uji saat ini:

```
uji.1795969744181@gmail.com / rahasia123
```

Untuk produksi, buat akun sendiri lalu naikkan peran:

```sql
update public.profiles set role = 'admin' where email = 'email-pengirim@domain.com';
```

Bersihkan artefak uji:

```sql
delete from public.materials where slug = 'materi-uji-coba';
delete from auth.users where email = 'uji.1795969744181@gmail.com';
delete from auth.users where is_anonymous = true;
```

## 10. Deploy

1. Vercel: import repo, isi tiga env di atas, `NEXT_PUBLIC_SITE_URL` = domain produksi.
2. Supabase → Authentication → URL Configuration: Site URL dan `https://domain/auth/callback`.
3. Kamera wajib HTTPS; tanpa itu `getUserMedia` diblokir.
4. Aktifkan backup/PITR sebelum dipakai publik.
