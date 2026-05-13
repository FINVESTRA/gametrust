# 🎯 Admin Panel Implementation - Complete Guide

## 📌 Overview
Admin dashboard lengkap untuk mengelola produk GameTrust dengan fitur:
- ✅ Tambah produk baru
- ✅ View semua produk
- ✅ Hapus produk
- ✅ Set harga & stok
- ✅ Kategori & badge

---

## 🚀 Quick Start

### 1. Admin Provisioning (Supabase)
Tambahkan email admin ke `ADMIN_EMAILS` di `server/.env` (comma-separated).
Setelah user login dan email terverifikasi, role akan otomatis menjadi `admin`.

### 2. Access Admin Panel
1. Login dengan admin account
2. Button "Admin Panel" akan muncul (warna emas) di navbar
3. Klik untuk masuk ke dashboard admin

---

## 🎨 Admin Dashboard Features

### A. Add Product Form
**Form fields:**
- **Nama Produk** (Required)
  - Contoh: "1050 Diamond", "Skin Hero", "Battle Pass"
  
- **Nama Game** (Required)
  - Contoh: "Legend of Ymir", "Mobile Legends", "Free Fire"
  
- **Deskripsi Produk** (Required)
  - Contoh: "Top up diamond resmi dengan harga terbaik"
  
- **Kategori** (Optional)
  - Default: akan menggunakan nama game
  - Contoh: "Koin Game", "Skin Premium", "Battle Pass"
  
- **Badge/Label** (Optional)
  - Default: "Popular"
  - Contoh: "Official", "New", "Promo", "Fast Delivery"
  
- **Harga (IDR)** (Required)
  - Contoh: 165000
  - Format: angka saja
  
- **Stok** (Required)
  - Contoh: 100
  - Format: angka saja

### B. Product List Table
Menampilkan:
- ID produk
- Nama produk
- Game name
- Harga (format IDR)
- Stok tersedia
- Action button (Hapus)

---

## 🛠️ Cara Menggunakan

### Step 1: Login ke Admin Account
```
1. Buka http://localhost:5173
2. Klik "Masuk / Daftar"
3. Login dengan email yang ada di ADMIN_EMAILS
4. Selesaikan verifikasi email jika diminta
5. Klik "Masuk"
```

### Step 2: Akses Admin Panel
```
1. Setelah login, akan ada button "Admin Panel" (warna emas)
2. Klik button tersebut
3. Masuk ke halaman admin dashboard
```

### Step 3: Tambah Produk Baru
```
Form: "Tambah Produk Baru"
1. Isi nama produk: "1050 Diamond"
2. Isi game: "Legend of Ymir"
3. Isi deskripsi: "Top up diamond resmi, aman & cepat"
4. (Optional) Kategori: "Koin Game"
5. (Optional) Badge: "Official"
6. Isi harga: 165000
7. Isi stok: 100
8. Klik "Tambah Produk"
9. Tunggu success message
10. List produk akan update otomatis
```

### Step 4: Lihat Semua Produk
```
Table: "Daftar Produk"
- Menampilkan semua produk yang pernah dibuat
- Format harga sudah otomatis jadi Rp
- Stok menunjukkan sisa barang
```

### Step 5: Hapus Produk
```
1. Scroll ke baris produk yang ingin dihapus
2. Klik button "Hapus" (warna merah)
3. Produk akan dihapus immediately
4. Dashboard akan auto-update
```

---

## 📊 Backend API Endpoints

### 1. Add Product
```
POST /api/admin/items
Headers: 
  - Authorization: Bearer {token}
  - Content-Type: application/json

Body:
{
  "title": "1050 Diamond",
  "game": "Legend of Ymir",
  "description": "Top up diamond",
  "price": 165000,
  "stock": 100,
  "category": "Koin Game",
  "badge": "Official"
}

Response:
{
  "message": "Produk berhasil ditambahkan"
}
```

### 2. Get All Products
```
GET /api/items
Headers:
  - Authorization: Bearer {token}

Response:
[
  {
    "id": 1,
    "title": "1050 Diamond",
    "game": "Legend of Ymir",
    "price": 165000,
    "stock": 100,
    ...
  }
]
```

### 3. Delete Product
```
DELETE /api/admin/items/:id
Headers:
  - Authorization: Bearer {token}

Response:
{
  "message": "Produk berhasil dihapus"
}
```

---

## 🔐 Security Features

### 1. Role-Based Access
```javascript
- Hanya user dengan role 'admin' yang bisa:
  ✅ Access /admin route
  ✅ POST/DELETE products
  ✅ View admin panel

- User biasa tidak bisa:
  ❌ Akses admin panel
  ❌ Tambah/hapus produk
  ❌ Lihat admin features
```

### 2. Token Validation
```javascript
- Setiap request admin harus punya token valid
- Token di-check di server dengan JWT
- Jika invalid/expired = 401 Unauthorized
```

### 3. Admin Button
```javascript
- Button "Admin Panel" hanya muncul jika:
  ✅ User sudah login
  ✅ User role = 'admin'
  ✅ Token masih valid
```

---

## 📝 Example Workflows

### Workflow 1: Add Multiple Products
```
1. Login as admin
2. Click "Admin Panel"
3. Add Product 1:
   - Title: "1k Diamond"
   - Game: "Legend of Ymir"
   - Price: 165000
   - Stock: 100
   - Badge: "Official"
   - Submit

4. Add Product 2:
   - Title: "500 Diamond"
   - Game: "Legend of Ymir"
   - Price: 85000
   - Stock: 200
   - Badge: "Popular"
   - Submit

5. Both products now visible in table
6. Homepage auto-update dengan products terbaru
```

### Workflow 2: Update Stock (via Delete & Recreate)
```
Current: 1050 Diamond dengan Stock 100
Ingin update jadi Stock 150

1. Klik button "Hapus"
2. Product dihapus dari list
3. Add Product lagi dengan Stock 150
4. Product baru dengan stock updated

Note: Fitur direct edit akan ditambah di future version
```

### Workflow 3: Manage Product Categories
```
1. Saat add product, bisa set kategori berbeda
2. Contoh:
   - "Koin Game" untuk currency
   - "Skin" untuk cosmetics
   - "Battle Pass" untuk seasonal items
   - "Bundle" untuk paket combo

3. Frontend bisa filter by category (di future update)
```

---

## ⚙️ Configuration

### Admin User Setup (First Time)
```bash
# Server auto-create admin saat start
# File: server/src/index.js - initDb()

# Default credentials:
Email: admin@gametrust.local
Password: admin123 (bcrypt hashed)
```

### Change Admin Password
```
BELUM DIIMPLEMENTASI - Coming soon!

Current: Delete user & recreate via DB
Better: Add "Change Password" feature di admin panel
```

### Add More Admins
```bash
# Manual via SQL:
INSERT INTO users 
(name, email, phone, password, role) 
VALUES 
('Admin 2', 'admin2@gametrust.local', null, 'hashed_pass', 'admin');

# Or: API endpoint (coming soon)
```

---

## 🐛 Troubleshooting

### Issue 1: Admin Button Tidak Muncul
**Cause:** User bukan admin atau belum login
**Solution:**
```
1. Logout & login dengan admin account
2. Email harus: admin@gametrust.local
3. Password: admin123
4. Button akan muncul di navbar
```

### Issue 2: Produk Tidak Masuk ke Homepage
**Cause:** Produk beda game atau filtering issue
**Solution:**
```
1. Saat add product, pastikan game = "Lagend of Ymir"
2. Homepage hanya show produk Legend of Ymir
3. Produk game lain tidak tampil di homepage
4. Tapi bisa di-query via API semua products
```

### Issue 3: Hapus Gagal / Error
**Cause:** Network issue atau server error
**Solution:**
```
1. Check server console untuk error message
2. Ensure token masih valid
3. Refresh halaman & coba lagi
4. Check browser console (F12) untuk error details
```

### Issue 4: Harga Tidak Muncul Format Rp
**Cause:** Currency formatting error
**Solution:**
```
1. Harga harus number, bukan string
2. Contoh BENAR: 165000
3. Contoh SALAH: "165000"
4. Format otomatis handle dari frontend
```

---

## 📈 Future Enhancements (TODO)

- [ ] Edit product (update harga, stok, deskripsi)
- [ ] Change admin password
- [ ] Add more admin users
- [ ] Product image upload
- [ ] Search products by name
- [ ] Filter by category/game
- [ ] View sales analytics
- [ ] Bulk import products (CSV)
- [ ] Export products (PDF/Excel)
- [ ] Inventory notifications (low stock)

---

## 📱 Responsive Design
```
Desktop: Full table layout dengan semua columns
Tablet: Compact table dengan scroll
Mobile: Card layout dengan swipe to action
```

---

## 🎯 Success Checklist

- [ ] Login dengan admin account
- [ ] Admin button muncul di navbar
- [ ] Berhasil add 1 produk
- [ ] Produk muncul di table
- [ ] Produk muncul di homepage
- [ ] Berhasil hapus produk
- [ ] Dashboard auto-update
- [ ] Tidak ada error di console
- [ ] Semua field validation working
- [ ] Admin panel fully functional ✅

---

**Last Updated:** April 2026  
**Status:** Production Ready
