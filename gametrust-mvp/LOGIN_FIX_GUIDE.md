# Cara Mengatasi Masalah Login/Daftar GameTrust MVP

## Masalah yang Ditemukan
1. **Port Mismatch**: Server di port 4001, Client akses port 4000 → **SUDAH DIPERBAIKI** (sekarang server pakai port 4000)
2. **Email Verification**: Supabase Auth memerlukan verifikasi email secara default
3. **Konfigurasi Supabase Auth**: Perlu diset dengan benar

## Langkah Perbaikan Lengkap

### 1. ✅ Port Sudah Diperbaiki
File `server/.env` sekarang: `PORT=4000` (sebelumnya 4001)

### 2. Konfigurasi Supabase Dashboard
Buka [Supabase Dashboard](https://app.supabase.com) untuk project: `aqabadbgiuytekylslvj`

**A. Authentication → URL Configuration:**
- Site URL: `http://localhost:5173`
- Redirect URLs: tambahkan `http://localhost:5173/auth`

**B. Authentication → Settings:**
- ✅ Enable email confirmations (biarkan aktif untuk keamanan)
- Atau disable jika mau skip verifikasi di development

### 3. Jalankan Aplikasi

Buka terminal di `c:\Users\Adiwinata\Downloads\gametrust-mvp\gametrust-mvp`:

```bash
# Install dependencies (jika belum)
npm run install:all

# Jalankan aplikasi
npm run dev
```

### 4. Test di Chrome

1. Buka Chrome dan akses: `http://localhost:5173/auth`
2. Klik tab **"Daftar"** untuk register
3. Isi:
   - Nama: (bebas)
   - Email: email valid Anda
   - Password: minimal 6 karakter
4. Klik **"Daftar"**
5. **Cek email** Anda (termasuk folder **Spam**)
6. Klik link verifikasi di email
7. Setelah verifikasi, kembali ke `http://localhost:5173/auth`
8. Login dengan email & password yang didaftarkan

### 5. Jika Masih Error

**Cek Browser Console (F12):**
- Lihat error message di tab Console
- Lihat network requests di tab Network

**Cek Server Terminal:**
- Lihat apakah ada error di terminal saat menjalankan `npm run dev`

**Common Issues:**
- "Invalid login credentials" → Email belum diverifikasi
- "Email rate limit exceeded" → Terlalu banyak request, tunggu beberapa menit
- "Failed to fetch" → Server tidak jalan atau port salah

### 6. Quick Test Tanpa Email Verification (Development Only)

Jika mau skip verifikasi email di development:

1. Buka Supabase Dashboard
2. Masuk ke **Authentication → Settings**
3. Disable **"Enable email confirmations"**
4. Atau gunakan **Magic Link** (tidak perlu password)

### 7. Admin Access

Email `adiwinatawildan@gmail.com` sudah didaftarkan sebagai admin di `ADMIN_EMAILS` di `server/.env`.

Setelah login dengan email tersebut, role otomatis menjadi `admin`.

---

## Test Sekarang!

Silakan jalankan:
```bash
cd c:\Users\Adiwinata\Downloads\gametrust-mvp\gametrust-mvp
npm run dev
```

Kemudian buka Chrome: `http://localhost:5173/auth`

Beritahu saya jika ada error spesifik! 🚀
