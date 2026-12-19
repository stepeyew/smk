# Project Requirement Document (PRD)
## 1. Nama Aplikasi
**Sistem Manajemen Kos (SMK)**

## 2. Latar Belakang
Pengelolaan properti kos yang masih dilakukan secara manual (pencatatan buku atau pesan singkat) sering menimbulkan kendala dalam pemantauan ketersediaan kamar, keterlambatan penagihan sewa, serta lambatnya penanganan keluhan kerusakan fasilitas penghuni.

## 3. Permasalahan
1. Sulitnya memantau status ketersediaan kamar secara akurat dan real-time.
2. Tidak adanya validasi otomatis terhadap aturan sewa (seperti minimal durasi sewa kamar VIP dan pencegahan pemesanan ganda pada kamar terisi).
3. Penanganan keluhan fasilitas dari penghuni tidak memiliki prioritas urgensi otomatis.

## 4. Tujuan Pengembangan
Membangun aplikasi web terintegrasi berbasis Python (FastAPI) dan JavaScript (Next.js & Node.js WebSocket) yang mendukung pencatatan transaksi persisten di PostgreSQL, audit aktivitas sistem, evaluasi urgensi pengaduan berbasis AI dengan mekanisme Retry & Fallback, serta pemantauan status kos secara real-time.

## 5. Target Pengguna
* **Admin / Pemilik Kos:** Mengelola data kamar, memantau transaksi booking & pembayaran, melihat audit log, dan menindaklanjuti keluhan prioritas.
* **Penghuni / Calon Penghuni:** Melihat katalog ketersediaan kamar, melakukan pemesanan kamar, membayar sewa, dan melaporkan kerusakan fasilitas.

## 6. Functional Requirements (FR)
* **FR-01:** Sistem mampu melakukan operasi CRUD data kamar kos (`nomor_kamar`, `tipe`, `harga_bulanan`, `status`).
* **FR-02:** Sistem mampu memproses pemesanan kamar dengan aturan bisnis (kamar harus berstatus `tersedia`, kamar `VIP` minimal sewa 3 bulan).
* **FR-03:** Sistem mampu memproses pembayaran sewa dengan berbagai metode (`Cash`, `Transfer`, `E-Wallet`) dan menghasilkan kode transaksi unik (`UUID`).
* **FR-04:** Sistem mampu menerima pengaduan fasilitas dan mengevaluasi tingkat urgensinya secara otomatis menggunakan AI Evaluator yang dilindungi Retry (Exponential Backoff) dan Fallback Service.
* **FR-05:** Sistem mampu mencatat seluruh riwayat akses API ke dalam struktur data immutable (`LogEntry`) dan menyimpannya ke database PostgreSQL.
* **FR-06:** Sistem mampu menampilkan notifikasi aktivitas dan *server push* berkala setiap 5 detik melalui WebSocket.

## 7. Non-Functional Requirements (NFR)
* **NFR-01 (Keamanan):** Konfigurasi rahasia (`DATABASE_URL`, `SECRET_TOKEN`) disimpan dalam environment variable (`.env`) dan tidak diekspos ke repository publik.
* **NFR-02 (Reliabilitas):** Kegagalan layanan eksternal AI tidak menghentikan aplikasi berkat mekanisme maksimal 3x retry dan fallback lokal.
* **NFR-03 (Performa):** Halaman katalog kamar tersedia dalam mode CSR (`/csr`) dan SSR (`/ssr`) yang terukur melalui Google Chrome Lighthouse.

## 8. Ruang Lingkup & Batasan Sistem
* **Ruang Lingkup:** Manajemen kamar, transaksi sewa & pembayaran, pengaduan fasilitas dengan AI Evaluator, monitoring WebSocket real-time, serta perbandingan rendering CSR vs SSR.
* **Batasan Sistem:** Proses pembayaran menggunakan simulasi perhitungan biaya admin dan generator UUID (belum terhubung ke payment gateway perbankan nyata).

## 9. Potensi Risiko Keamanan & Mitigasi (Bagian G)
1. **SQL Injection:** Dimitrigasi dengan menggunakan SQLAlchemy ORM sehingga seluruh query menggunakan *parameterized query* dan tidak menggabungkan string input secara mentah.
2. **Kebocoran Kredensial Database & Token:** Dimitrigasi dengan menyimpan kredensial pada file `.env` yang dibaca via `python-dotenv` dan memasukkannya ke dalam `.gitignore`.
3. **Input Data Tidak Valid / Manipulasi Payload:** Dimitrigasi dengan validasi skema ketat menggunakan Pydantic pada setiap endpoint REST API (mengembalikan HTTP `422 Unprocessable Entity` jika tipe atau batas nilai melanggar aturan).
