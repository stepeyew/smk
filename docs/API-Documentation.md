# API Documentation — Sistem Manajemen Kos (SMK)

Base URL: `http://localhost:8000` (Swagger UI interaktif tersedia di `http://localhost:8000/docs`)

## 1. Autentikasi & Profil Pengguna

| Method | Endpoint | Fungsi | Status Sukses |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Login akun Pengelola Kos (`admin`) dan Penghuni Kos aktif | `200 OK` |
| `GET` | `/api/auth/me/{user_id}` | Mengambil detail profil pengguna beserta status kamar | `200 OK` |
| `PUT` | `/api/auth/profile/{user_id}` | Memperbarui data profil dan kata sandi pengguna | `200 OK` |

## 2. Manajemen Kamar & Penghuni

| Method | Endpoint | Fungsi | Status Sukses |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/rooms` | Mengambil seluruh daftar kamar kos dari PostgreSQL | `200 OK` |
| `POST` | `/api/rooms` | Menambahkan kamar baru (dengan validasi anti-duplikasi nomor kamar) | `201 Created` |
| `PUT` | `/api/rooms/{room_id}` | Memperbarui detail unit kamar | `200 OK` |
| `PATCH` | `/api/rooms/{room_id}/status` | Mengubah status kamar (`tersedia` / `terisi` / `perbaikan`) | `200 OK` |
| `DELETE` | `/api/rooms/{room_id}` | Menghapus unit kamar yang tidak sedang ditempati | `200 OK` |
| `GET` | `/api/users` | Mengambil daftar penghuni aktif dan riwayat penghuni keluar | `200 OK` |
| `POST` | `/api/admin/assign-tenant` | Mendaftarkan akun penghuni, menempatkan kamar, dan membuat tagihan awal | `201 Created` |
| `PUT` | `/api/admin/tenants/{tenant_id}` | Memperbarui data identitas penghuni kos | `200 OK` |
| `POST` | `/api/admin/checkout-tenant/{tenant_id}` | Memproses *check-out* penghuni, menonaktifkan login, dan mengosongkan kamar | `200 OK` |

## 3. Tagihan, Pembayaran, Pengaduan AI, & Audit Log

| Method | Endpoint | Fungsi | Status Sukses |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/admin/send-bill` | Mengirim tagihan sewa bulanan baru beserta tanggal jatuh tempo ke penghuni | `201 Created` |
| `DELETE` | `/api/admin/bills/{payment_id}` | Menghapus tagihan yang belum lunas | `200 OK` |
| `GET` | `/api/payments` | Mengambil daftar tagihan dan riwayat pembayaran lunas | `200 OK` |
| `POST` | `/api/tenant/pay-bill/{payment_id}` | Melunasi tagihan penghuni menggunakan metode bayar (`IPaymentMethod`) | `200 OK` |
| `POST` | `/api/complaints` | Mengirim pengaduan fasilitas untuk dinilai AI Evaluator (dengan Retry & Fallback) | `201 Created` |
| `GET` | `/api/complaints` | Mengambil riwayat pengaduan beserta hasil urgensi AI dan balasan pengelola | `200 OK` |
| `PATCH` | `/api/admin/complaints/{complaint_id}/reply` | Mengirim tanggapan/balasan dan status penanganan pengaduan oleh pengelola | `200 OK` |
| `GET` | `/api/audit-logs` | Menampilkan ringkasan metrik dan riwayat akses HTTP API (`MemoryLogTracker`) | `200 OK` |
