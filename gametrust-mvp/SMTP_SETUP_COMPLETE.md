# 📧 SMTP Setup Guide untuk OTP Email GameTrust

## 🎯 Tujuan
Mengatur Email OTP agar dapat dikirim ke email pengguna saat registrasi menggunakan salah satu provider email gratis.

## 📝 File Konfigurasi
**Lokasi:** `server/.env`

---

## ✅ Opsi 1: Gmail (Recommended - Paling Mudah)

### Keuntungan:
- ✅ Gratis selamanya
- ✅ Tidak perlu verifikasi kartu kredit
- ✅ Setup paling mudah
- ✅ Reliable & fast

### Langkah Setup:

#### 1. Siapkan Google Account
- Pastikan Anda sudah memiliki Google Account aktif
- Login ke: https://myaccount.google.com

#### 2. Aktifkan 2-Step Verification (2FA)
- Buka: https://myaccount.google.com/security
- Klik "2-Step Verification"
- Ikuti langkah-langkah untuk setup (SMS atau Authenticator app)
- **PENTING:** 2FA harus aktif untuk generate app password

#### 3. Generate App Password
- Setelah 2FA aktif, kunjungi: https://myaccount.google.com/app-passwords
- Pilih:
  - **App:** Mail
  - **Device:** Windows Computer (atau device yang Anda gunakan)
- Klik "Generate"
- Google akan menampilkan 16-character password

#### 4. Copy ke .env File
Buka `server/.env` dan tambahkan/update:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your.email@gmail.com
SMTP_PASS=your_16_char_app_password
OTP_EMAIL_FROM=GameTrust <your.email@gmail.com>
```

**Contoh Lengkap:**
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=admin@gmail.com
SMTP_PASS=abcd efgh ijkl mnop
OTP_EMAIL_FROM=GameTrust <admin@gmail.com>
```

#### 5. Test
```bash
npm start
# Buka client dan coba register dengan email
# Email OTP akan terkirim dalam 1-5 detik
```

---

## 🔄 Opsi 2: Outlook/Hotmail (Gratis)

### Keuntungan:
- ✅ Tidak perlu 2FA setup yang kompleks
- ✅ Gratis selamanya
- ✅ Reliable

### Langkah Setup:

#### 1. Login ke Outlook
- https://outlook.live.com atau https://hotmail.com

#### 2. Update .env
```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your.email@outlook.com
SMTP_PASS=your_outlook_password
OTP_EMAIL_FROM=GameTrust <your.email@outlook.com>
```

#### 3. Test
```bash
npm start
```

---

## 🚀 Opsi 3: SendGrid (100 emails/hari gratis)

### Keuntungan:
- ✅ Gratis 100 email per hari
- ✅ Professional email service
- ✅ Good reputation

### Langkah Setup:

#### 1. Daftar SendGrid
- https://sendgrid.com/free
- Isi form registrasi
- Verify email Anda
- Pilih "Free Plan"

#### 2. Generate API Key
- Login ke SendGrid dashboard
- Settings → API Keys
- Klik "Create API Key"
- Copy API Key (format: `SG.xxxxxxxxxxxxxxxx`)

#### 3. Update .env
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASS=SG.your_api_key_here
OTP_EMAIL_FROM=noreply@gametrust.local
```

#### 4. Test
```bash
npm start
```

---

## 📦 Opsi 4: Mailgun (1000 emails/bulan gratis)

### Keuntungan:
- ✅ Gratis 1000 email per bulan
- ✅ Excellent documentation
- ✅ Developer-friendly

### Langkah Setup:

#### 1. Daftar Mailgun
- https://www.mailgun.com
- Sign up dengan email
- Verify email
- Pilih free tier

#### 2. Get SMTP Credentials
- Dashboard → Sending → Overview
- Copy SMTP credentials dari sandbox domain
- Format: `postmaster@sandbox...mailgun.org`

#### 3. Update .env
```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=postmaster@sandbox.mailgun.org
SMTP_PASS=your_mailgun_password
OTP_EMAIL_FROM=noreply@sandbox.mailgun.org
```

#### 4. Test
```bash
npm start
```

---

## 🧪 Testing OTP Email

### Step-by-Step Testing:

#### 1. Start Server
```bash
cd server
npm start
# Jika menggunakan npm.cmd (Windows):
npm.cmd start
```

#### 2. Start Client (Terminal baru)
```bash
cd client
npm run dev
```

#### 3. Test Registration Flow
- Buka http://localhost:5173
- Klik "Masuk / Daftar"
- Klik tab "Daftar"
- Masukkan email Anda
- Klik "Kirim OTP"
- **Cek email Anda** (termasuk folder Spam/Junk)

#### 4. Hasil yang Diharapkan
- Email diterima dalam 1-10 detik
- Subjek: "Kode OTP GameTrust"
- Isi: `123456 adalah kode OTP GameTrust. Berlaku 5 menit. Jangan bagikan kode ini.`

---

## 🔍 Troubleshooting

### Masalah: OTP Tidak Terkirim

**Solusi 1: Cek .env sudah correct**
```bash
# Pastikan format benar (tidak ada spasi ekstra)
cat server/.env
```

**Solusi 2: Cek console server**
```
[OTP EMAIL DEV] user@gmail.com -> 123456
```
Jika melihat ini = SMTP tidak configure, check `.env` lagi

**Solusi 3: Cek folder Spam**
- Email sering masuk ke folder Spam/Promotions
- Add sender email ke contacts

**Solusi 4: Check network**
```bash
# Cek koneksi ke SMTP
ping smtp.gmail.com
```

**Solusi 5: Firewall/Antivirus**
- Beberapa firewall memblokir SMTP port 587
- Coba exception atau restart firewall

### Masalah: Error "Server OTP email belum aktif"

Berarti SMTP configuration missing atau incomplete:
```env
# Pastikan KETIGA ini ada:
SMTP_HOST=...
SMTP_USER=...
SMTP_PASS=...
```

### Masalah: 550/553 Error (Gmail)

Berarti app password salah atau belum generate:
- Hapus yang lama dari https://myaccount.google.com/app-passwords
- Generate yang baru
- Update di .env

### Masalah: Timeout/Slow Email

Kemungkinan:
- Network slow (coba di WiFi beda)
- Provider email busy
- Port 587 terblokir (coba provider lain)

---

## ✨ Best Practices

### 1. Security
```env
# JANGAN commit .env ke Git!
# Tambahkan ke .gitignore:
echo "server/.env" >> .gitignore
```

### 2. Development vs Production
```env
# Development (localhost testing)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false

# Production (live server)
SMTP_SECURE=true  # Use TLS/SSL
SMTP_PORT=465     # Secure port
```

### 3. Monitor Email
Jaga track penggunaan email:
- **Gmail**: 500 emails/hari (free account)
- **SendGrid**: 100 emails/hari (free tier)
- **Mailgun**: 1000 emails/month (free tier)

### 4. Error Handling
Server akan:
- ✅ Retry OTP jika gagal first time
- ✅ Log error ke console untuk debugging
- ✅ Delete OTP dari database jika gagal

---

## 📋 Checklist Setup

- [ ] Choose provider (Gmail recommended)
- [ ] Create account / setup API
- [ ] Generate password / API key
- [ ] Update `server/.env` with credentials
- [ ] Verify format (no extra spaces)
- [ ] Restart server: `npm start`
- [ ] Test email delivery (send OTP)
- [ ] Check inbox & spam folder
- [ ] Verify OTP code format
- [ ] Done! ✅

---

## 🎓 Additional Resources

### Gmail App Passwords
- https://myaccount.google.com/app-passwords
- https://support.google.com/accounts/answer/185833

### Outlook SMTP Settings
- https://support.microsoft.com/en-us/office/pop-imap-and-smtp-settings-8361e398-8af4-4e97-b147-6c6c4ac95340

### SendGrid
- https://sendgrid.com/docs/for-developers/sending-email/integrating-with-the-smtp-api/

### Mailgun
- https://documentation.mailgun.com/en/latest/user_manual.html#smtp-credentials

---

## 💡 Pro Tips

1. **Test dengan email pribadi dulu**
   - Jangan langsung pakai production email
   - Test dengan test@gmail.com, test@outlook.com, dll

2. **Monitor spam folder**
   - Email pertama kali sering masuk spam
   - Check & mark as "not spam"

3. **Keep password aman**
   - Jangan share .env file
   - Use `.env.example` untuk template (tanpa password)

4. **Set OTP timeout**
   ```env
   OTP_TTL_MINUTES=5  # Expire after 5 minutes
   ```

---

**Status:** Ready to setup! 🚀  
Pilih salah satu opsi di atas dan ikuti langkah-langkahnya.
