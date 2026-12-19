# API Documentation — Sistem Manajemen Kos

Base URL: `http://localhost:8000` (Swagger UI interaktif tersedia di `http://localhost:8000/docs`)

| Method | Endpoint | Fungsi | Status Sukses |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/rooms` | Menambahkan data kamar kos baru dengan validasi Pydantic | `201 Created` |
| `GET` | `/api/rooms` | Mengambil seluruh daftar kamar kos dari PostgreSQL | `200 OK` |
| `PATCH` | `/api/rooms/{room_id}/status` | Memperbarui status ketersediaan kamar (`tersedia`/`terisi`/`perbaikan`) | `200 OK` |
| `DELETE` | `/api/rooms/{room_id}` | Menghapus data kamar berdasarkan ID | `200 OK` |
| `POST` | `/api/bookings` | Membuat transaksi pemesanan kamar & validasi aturan bisnis kos | `201 Created` |
| `POST` | `/api/payments` | Memproses pembayaran sewa & menghasilkan kode transaksi `UUID` | `201 Created` |
| `POST` | `/api/complaints` | Mengirim pengaduan fasilitas untuk dinilai AI Evaluator (dengan Retry & Fallback) | `201 Created` |
| `GET` | `/api/complaints` | Mengambil riwayat pengaduan fasilitas beserta hasil evaluasi urgensi | `200 OK` |
| `GET` | `/api/audit-logs` | Menampilkan ringkasan metrik dan riwayat akses API (`MemoryLogTracker`) | `200 OK` |
