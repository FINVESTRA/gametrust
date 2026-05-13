# 🔧 Cara Fix Gmail OTP Error (535-5.7.8)

> Legacy: proyek sekarang menggunakan Supabase Auth dengan verifikasi email bawaan.
> Dokumen ini hanya untuk referensi jika Anda ingin kembali ke flow OTP lama.

## ❌ Error yang Muncul
```
Invalid login: 535-5.7.8 Username and Password not accepted. 
For more information, go to 535 5.7.8 
https://support.google.com/mail/?p=BadCredentials
```

**Artinya:** Username dan password untuk Gmail SMTP tidak benar atau tidak dikonfigurasi dengan baik.

---

## ✅ Solusi: Setup Gmail App Password (3 Langkah Mudah)

### Langkah 1: Aktifkan 2-Step Verification di Google

1. **Login ke Google Account**
   - Buka: https://myaccount.google.com
   - Login dengan email Gmail Anda

2. **Pergi ke Security**
   - Klik menu "Security" di sidebar kiri
   - URL: https://myaccount.google.com/security

3. **Cari "2-Step Verification"**
   - Scroll ke bawah
   - Klik "2-Step Verification"
   - Klik "Get Started"

4. **Pilih metode verifikasi**
   - Pilih **SMS** atau **Authenticator App** (terserah)
   - Ikuti instruksi untuk setup
   - Klik "Turn On"

📌 **PENTING:** 2-Step Verification HARUS aktif untuk generate app password!

---

### Langkah 2: Generate App Password

Setelah 2-Step Verification aktif:

1. **Kembali ke Security**
   - https://myaccount.google.com/security

2. **Scroll ke bawah**
   - Cari menu **"App passwords"**
   - Jika tidak ada, berarti 2-Step Verification belum benar-benar aktif

3. **Klik "App passwords"**
   - Pilih **App:** "Mail"
   - Pilih **Device:** "Windows Computer" (atau device Anda)
   - Klik **"Generate"**

4. **Copy Password**
   - Google akan menampilkan 16 character password
   - Format: `abcd efgh ijkl mnop` (dengan spasi)
   - Copy ke clipboard

---

### Langkah 3: Update File `.env`

**File:** `server/.env`

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your.email@gmail.com
SMTP_PASS=abcdefghijklmnop
OTP_EMAIL_FROM=GameTrust <your.email@gmail.com>
```

**Perhatian:**
- ✅ SMTP_USER: Email Gmail Anda (contoh: `admin@gmail.com`)
- ✅ SMTP_PASS: 16 character app password (tanpa spasi)
- ✅ OTP_EMAIL_FROM: Bisa sama dengan SMTP_USER

**Contoh yang BENAR:**
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=admin@gmail.com
SMTP_PASS=abcdefghijklmnop
OTP_EMAIL_FROM=GameTrust <admin@gmail.com>
```

---

## 🧪 Testing

Setelah update `.env`:

```bash
# Terminal 1: Server
cd server
npm start
# atau: npm.cmd start (di Windows)

# Terminal 2: Client (baru)
cd client
npm run dev
```

### Test Flow:
1. Buka http://localhost:5173
2. Klik "Masuk / Daftar"
3. Klik "Daftar"
4. Masukkan email Gmail Anda
5. Klik "Kirim OTP"
6. **Tunggu 5-10 detik**
7. Cek inbox email Anda

✅ **Jika berhasil:**
- Email terkirim dengan subject: "Kode OTP GameTrust"
- Isi: `123456 adalah kode OTP GameTrust...`

❌ **Jika masih gagal:**
- Cek folder **Spam/Promotions**
- Lihat console server untuk error message
- Ikuti troubleshooting di bawah

---

## 🔍 Troubleshooting

### Issue 1: 2-Step Verification tidak muncul

**Cause:** Sudah aktif atau tidak ada di account ini

**Solution:**
```
1. Cek apakah sudah aktif:
   https://myaccount.google.com/security
   
2. Jika sudah aktif tapi tidak terlihat, restart browser
3. Atau gunakan Incognito Mode

4. Alternatif: Pakai Outlook atau SendGrid (lihat opsi lain)
```

### Issue 2: App passwords tidak ada di Security menu

**Cause:** 2-Step Verification belum benar-benar aktif

**Solution:**
```
1. Pastikan sudah klik "Turn On" di 2-Step Verification
2. Verify dengan SMS atau Authenticator app
3. Tunggu beberapa menit
4. Refresh browser
5. Cek kembali di https://myaccount.google.com/app-passwords
```

### Issue 3: Error "535-5.7.8 Username and Password not accepted"

**Cause:** Password salah atau 16-character app password belum di-generate

**Solution:**
```
1. Buka https://myaccount.google.com/app-passwords
2. Generate BARU app password
3. Copy password tanpa spasi
4. Update di server/.env
5. Restart server: npm start
6. Test lagi
```

### Issue 4: Email masuk Spam

**Cause:** Gmail menganggap email sebagai spam

**Solution:**
```
1. Di Gmail, buka email dari GameTrust
2. Klik 3 dots menu
3. Klik "Report not spam" atau "Add to contacts"
4. Selanjutnya akan masuk Inbox
```

### Issue 5: Timeout / Slow Email

**Cause:** Network atau port 587 terblokir

**Solution:**
```
1. Cek connection:
   ping smtp.gmail.com
   
2. Jika stuck, firewall mungkin block port 587
3. Alternatif: Pakai SendGrid atau Mailgun (no firewall issues)
```

---

## 📋 Checklist

- [ ] 2-Step Verification aktif
- [ ] App Password di-generate
- [ ] Password di-copy (16 character)
- [ ] `.env` sudah update
- [ ] Server di-restart
- [ ] Test email terkirim
- [ ] Email masuk inbox (bukan spam)
- [ ] OTP code valid 5 menit
- [ ] Registration berhasil ✅

---

## 💾 Cara Simpan File `.env`

### Windows:
```
1. Buka File Explorer
2. Navigate ke: gametrust-mvp\server
3. Double-click file `.env`
4. Edit dengan Notepad atau VS Code
5. Save: Ctrl + S
6. Restart npm
```

### VS Code:
```
1. Buka folder `server` di VS Code
2. Klik file `.env`
3. Edit value di sebelah `=`
4. Save: Ctrl + S
5. Terminal: npm start
```

---

## 🎓 Video/Guide Reference

- Gmail App Passwords: https://support.google.com/accounts/answer/185833
- Less Secure Apps (old method): https://support.google.com/accounts/answer/6010255

---

## 🆘 Masih Tidak Bisa?

### Alternatif 1: Pakai Outlook (lebih mudah)

```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your.email@outlook.com
SMTP_PASS=your-outlook-password
OTP_EMAIL_FROM=GameTrust <your.email@outlook.com>
```

- Tidak perlu 2-Step Verification
- Langsung bisa dipakai

### Alternatif 2: Pakai SendGrid (paling reliable)

- Daftar: https://sendgrid.com/free
- Generate API Key
- Update `.env` dengan API key

---

## 📞 Summary Cepat

| Langkah | Aksi |
|---------|-----|
| 1 | Login: https://myaccount.google.com |
| 2 | Enable 2-Step Verification |
| 3 | Generate App Password |
| 4 | Copy 16-char password |
| 5 | Update `server/.env` |
| 6 | Restart server: `npm start` |
| 7 | Test: Register dengan email |
| 8 | Cek inbox untuk OTP email |

---

**Status:** Production Ready setelah setup selesai ✅

Jika masih ada pertanyaan, baca ulang langkah 1-3 atau gunakan alternatif Outlook/SendGrid.
