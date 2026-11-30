# RuangIsyarat

Tugas Kelompok 3 Mata Kuliah Pemrograman Berbasis Website

Nama anggota kelompok :
Alana Ryan Saputra		10124087
Ananda Naufal Mukhtar	10124135
Fakhri Ahmad Rafael		10124431
M. Nazhan Fadillah		10124920
Nadia Ilma Kurnia	 	11124019
Sabrina Alaudina Salmon 	11124262


Repositori ini dipisah menjadi dua bagian agar mudah dikelola dan dibagikan ke GitHub.

```
ruangisyarat-app/
├── frontend/   # aplikasi web Next.js (UI, auth, API route, model di browser)
└── backend/    # skema database, skrip pelatihan model, catatan serah terima
```

## frontend

Next.js 15 + React 19 + TypeScript. Berisi semua halaman pengguna dan panel admin, autentikasi Supabase, API route, serta menjalankan model pengenalan isyarat di browser.

```bash
cd frontend
npm install
npm run dev      # http://localhost:3000
npm run build
```

Env berada di `backend/.env` (contohnya `backend/.env.example`). `frontend/next.config.ts` memuat berkas itu saat build maupun runtime, jadi tidak ada `.env` di folder frontend.

Saat deploy ke Vercel, isi variabel yang sama di dashboard (Settings → Environment Variables): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`.

## backend

Tidak ada server terpisah: backend-nya adalah Supabase (Postgres + RLS + Auth). Folder ini menyimpan aset yang mengelolanya.

- `backend/supabase/migrations/` — skema dan policy, dijalankan berurutan lewat SQL Editor Supabase
- `backend/scripts/train_model.py` — melatih ulang model huruf, hasilnya ditulis ke `frontend/public/model/mlp.json`
- `backend/scripts/generate_assets.py` — menurunkan langkah peragaan dan manifest gambar, hasilnya ke `frontend/lib/data/` dan `frontend/public/contoh/`
- `backend/BACKEND_HANDOFF.md` — kondisi kode, API, RLS, batasan, dan backlog untuk tim backend

## Urutan menyiapkan dari nol

1. Jalankan migrasi di `backend/supabase/migrations/` (0001 → 0006) di project Supabase.
2. Isi `frontend/.env.local`.
3. `cd frontend && npm install && npm run dev`.
4. Buat akun, lalu naikkan peran admin lewat SQL (`backend/BACKEND_HANDOFF.md` bagian 9).
