# OTP Email Setup Guide untuk GameTrust

> Legacy: proyek sekarang menggunakan Supabase Auth dengan verifikasi email bawaan.
> Dokumen ini hanya untuk referensi jika Anda ingin kembali ke flow OTP lama.

## Status Saat Ini
Server sudah siap untuk mengirim OTP via email. Yang perlu Anda lakukan adalah mengkonfigurasi SMTP credentials di file `.env`.

## File Konfigurasi
Lokasi: `server/.env`

### Opsi 1: Gmail (Recommended - Gratis)
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=emailpengirim@gmail.com
SMTP_PASS=app_password_gmail
OTP_EMAIL_FROM=GameTrust <emailpengirim@gmail.com>
```

**Langkah-langkah:**
1. Login ke Google Account
2. Buka https://myaccount.google.com/app-passwords
3. Generate "App Password" untuk Mail/Windows
4. Copy password tersebut ke `SMTP_PASS`
5. Pastikan 2FA sudah diaktifkan di akun Google

### Opsi 2: Outlook (Gratis)
```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=email@outlook.com
SMTP_PASS=password_outlook
OTP_EMAIL_FROM=GameTrust <email@outlook.com>
```

### Opsi 3: SendGrid (Gratis untuk 100 email/hari)
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASS=SG.xxxxxxxxxxxxxxxx
OTP_EMAIL_FROM=noreply@gametrust.local
```

1. Daftar di https://sendgrid.com
2. Generate API Key
3. Username harus "apikey", password adalah API key Anda

### Opsi 4: Mailgun (Gratis untuk 1000 email/bulan)
```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=postmaster@sandbox.mailgun.org
SMTP_PASS=password_mailgun
OTP_EMAIL_FROM=noreply@sandbox.mailgun.org
```

## Testing OTP
1. Jalankan server: `npm start` (di folder `server/`)
2. Buka client: `npm run dev` (di folder `client/`)
3. Ke halaman Daftar
4. Masukkan email yang valid
5. Klik "Kirim OTP"
6. Cek email Anda (termasuk folder Spam)

## Troubleshooting

### OTP tidak terkirim
- Cek .env sudah benar
- Cek password/app-password sudah benar
- Cek firewall/antivirus tidak memblokir
- Lihat console server untuk error messages

### Error: "Server OTP email belum aktif"
- SMTP configuration tidak lengkap atau salah
- Periksa kembali SMTP_HOST, SMTP_USER, SMTP_PASS

### Development Mode
Jika SMTP belum dikonfigurasi, server akan log OTP ke console:
```
[OTP EMAIL DEV] user@gmail.com -> 123456
```

Ini berguna untuk development testing tanpa setup email provider.

## Variables Lainnya (Opsional)
```env
JWT_SECRET=your-secret-key-here
PORT=4000
OTP_TTL_MINUTES=5
```

## Dukungan
Jika ada masalah, hubungi provider SMTP yang digunakan atau lihat dokumentasi mereka.
