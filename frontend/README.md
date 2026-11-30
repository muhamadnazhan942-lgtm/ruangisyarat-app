# RuangIsyarat — aplikasi web

Implementasi PRD `ruangisyarat/PRD.md` (M1: skema profil, autentikasi, proteksi rute).

## Stack

- Next.js 15 App Router + React 19 + TypeScript
- Supabase (Auth + Postgres + RLS) lewat `@supabase/ssr`
- Gaya: CSS biasa dengan token di `app/globals.css`

## Menyiapkan

1. Salin `.env.example` menjadi `.env.local`, isi:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (anon/publishable, bukan service role)
2. Jalankan migrasi `supabase/migrations/0001_profiles.sql` di SQL Editor Supabase.
3. Di Supabase → Authentication → URL Configuration:
   - Site URL: `http://localhost:3000`
   - Redirect URL tambahan: `http://localhost:3000/auth/callback`
4. `npm run dev`, buka `http://localhost:3000`.

Tanpa langkah 1, halaman menampilkan pemberitahuan konfigurasi, bukan formulir.

## Peran admin

Semua akun baru berperan `user`. Untuk menjadikan akun admin, jalankan sekali di SQL Editor:

```sql
update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'admin@contoh.com');
```

## Rute

| Rute | Akses | Isi |
| --- | --- | --- |
| `/masuk` | publik | Form masuk |
| `/daftar` | publik | Form daftar |
| `/lupa-sandi` | publik | Permintaan tautan reset |
| `/reset-kata-sandi` | sesi pemulihan | Kata sandi baru |
| `/beranda` | sesi aktif | Ringkasan akun, status, jalan masuk ke materi |
| `/abjad` | sesi aktif | Daftar materi terbit |
| `/abjad/[slug]` | sesi aktif | Grid simbol, petunjuk bentuk, tandai dikuasai |
| `/latihan` | sesi aktif | Latihan kamera (TensorFlow.js di perangkat) |
| `/api/materials` | sesi aktif | Daftar materi terbit |
| `/api/materials/[slug]` | sesi aktif | Materi + simbol + status progres |
| `POST /api/progress` | sesi aktif | Simpan status simbol |
| `/admin` | peran `admin` + status `active` | Panel admin (isi menyusul di M2) |
| `/auth/callback` | publik | Penukaran kode OAuth/magic link |
| `POST /auth/signout` | sesi aktif | Keluar |

## Pemeriksaan

```bash
npm run typecheck
npm run build
```

## Batas M1

Kamera dan inferensi berjalan di klien (M3). Materi dan progres sudah jalan di atas tabel `materials`, `material_items`, dan `progress`. `quiz_attempts` dibuat pada M4, CRUD admin pada M6.

### Model deteksi

Pipeline yang dipakai: MediaPipe HandLandmarker mengekstrak 21 landmark tangan (63 angka), lalu MLP 63→128→64→24 dihitung di browser.

| Berkas | Isi |
|---|---|
| `public/model/mlp.json` | Bobot MLP + scaler + 26 kelas (A–Z) |
| `public/model/hand_landmarker.task` | Model deteksi tangan MediaPipe |
| `public/wasm/*` | Runtime WASM MediaPipe, disajikan lokal (tanpa CDN) |

Asal model: proyek `capstone-sign-language-main` (T3), dilatih pada dataset landmark [sid220/asl-now-fingerspelling](https://huggingface.co/datasets/sid220/asl-now-fingerspelling) (MIT). Alfabet satu tangan pada dataset itu identik dengan huruf statis SIBI, jadi dipakai sebagai titik awal.

Akurasi terukur ulang di mesin ini: **97,1%** pada 243 sampel A–D (`A 63/65`, `B 69/69`, `C 53/53`, `D 51/56`).

### Melatih ulang

```bash
python scripts/train_model.py --data <folder data/landmarks>            # 26 huruf A–Z
python scripts/train_model.py --data <folder> --letters ABCDEFGHIJKLMNOPQRSTUVWXYZ
```

Menulis `public/model/mlp.json` dan laporan per huruf di `scripts/output/train-report.txt`.

### Contoh gambar dan langkah peragaan

`scripts/generate_assets.py` menurunkan teks langkah dari rasio kelurusan jari tiap huruf (median puluhan sampel) dan menulis manifest `lib/data/symbol-assets.json`.

Ilustrasi tangan di `public/contoh/<HURUF>.png` dipotong dari bagan SIBI yang diberikan pemilik produk (26 tangan dideteksi lewat warna kulit, dibersihkan, lalu diperbesar). Opsi `--no-svg` mencegah skrip menimpa PNG tersebut; tanpa opsi itu skrip menggambar diagram landmark `.svg` sebagai alternatif.

Seed M2 ada di `supabase/migrations/0002_materials.sql`: 26 huruf alfabet dan 10 angka.
