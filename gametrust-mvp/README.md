# GameTrust MVP

Aplikasi website full-stack sederhana untuk RMT/game marketplace internal dengan 2 aksi utama: **Beli** dan **Jual**.

## Konsep
- User bisa register/login.
- User bisa membeli barang dari stok admin.
- User bisa mengajukan jual barang ke admin.
- Admin yang menyimpan dan mengelola barang/stok.
- Admin bisa approve/reject order beli dan request jual.
- Homepage langsung menampilkan katalog game populer.
- Statistik transaksi di homepage berjalan real-time (otomatis update saat ada transaksi baru).

## Stack
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: Supabase Postgres
- Auth: Supabase Auth (email verification)

## Cara Menjalankan

1. Buat project Supabase.
2. Jalankan SQL di [supabase_schema.sql](supabase_schema.sql) via Supabase SQL Editor.
3. Atur Supabase Auth:
	- Enable email confirmations.
	- Site URL: `http://localhost:5173`.
	- Redirect URL: `http://localhost:5173/auth`.
4. Buat file `server/.env` dari `server/.env.example` dan isi:
	- `SUPABASE_URL`
	- `SUPABASE_SERVICE_ROLE_KEY`
	- `ADMIN_EMAILS`
5. Buat file `client/.env` dari `client/.env.example` dan isi:
	- `VITE_SUPABASE_URL`
	- `VITE_SUPABASE_ANON_KEY`
6. Jalankan command berikut:

```bash
npm run install:all
npm run dev
```

Frontend: `http://localhost:5173`  
Backend API: `http://localhost:4000`

Route penting frontend:
- Dashboard: `http://localhost:5173/`
- Halaman auth: `http://localhost:5173/auth`

## Verifikasi Email

- Setelah register, user harus verifikasi email sebelum bisa login.
- Jika belum verifikasi, login akan ditolak.

## Admin Provisioning

- Tambahkan email admin ke `ADMIN_EMAILS` (comma-separated).
- Saat admin login pertama kali, role akan otomatis menjadi `admin`.

## Statistik Real-Time Dashboard

- Frontend subscribe ke endpoint SSE: `GET /api/public/live`.
- Saat ada aksi beli/jual/approval admin, backend broadcast payload dashboard terbaru.
- Counter seperti **Total Transaksi** dan **Pengguna Bertransaksi** berubah otomatis tanpa refresh.

## Catatan
Ini MVP awal untuk pengembangan lokal. Untuk production, tambahkan validasi lebih kuat, payment gateway, audit log, dan keamanan tambahan.
