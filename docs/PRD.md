# Project Requirement Document (PRD)

## 1. Nama Aplikasi
**Sistem Manajemen Kos (SMK)**

## 2. Latar Belakang
Pengelolaan operasional rumah kos yang masih dilakukan secara manual (pencatatan buku atau pesan singkat terpisah) sering menimbulkan kendala dalam memantau ketersediaan kamar, menagih uang sewa bulanan, menangani keluhan kerusakan fasilitas sesuai tingkat daruratnya, serta menjaga komunikasi antara pengelola dan penghuni kos.

## 3. Permasalahan
1. Sulitnya memantau status ketersediaan kamar, data penghuni aktif/keluar, dan arus pendapatan sewa secara terpusat.
2. Tidak adanya validasi otomatis terhadap aturan bisnis kos (anti-duplikasi nomor kamar dan akun, penguncian status kamar yang sedang dihuni, serta aturan durasi sewa kamar VIP).
3. Penanganan keluhan fasilitas dari penghuni tidak memiliki klasifikasi prioritas urgensi otomatis.
4. Keterbatasan saluran komunikasi *real-time* yang memisahkan obrolan umum kos, chat pribadi penghuni–pengelola, dan grup internal sesama penghuni.

## 4. Tujuan Pengembangan
Membangun aplikasi web terintegrasi berbasis Python (**FastAPI** + **PostgreSQL**) dan JavaScript (**Next.js** + **Node.js WebSocket**) yang mendukung pengelolaan hunian dua peran (*Pengelola Kos* dan *Penghuni Kos*), evaluasi urgensi pengaduan otomatis berbasis AI dengan ketahanan *Retry & Fallback*, komunikasi chat *real-time*, serta evaluasi performa rendering CSR dan SSR.

## 5. Target Pengguna
* **Pengelola Kos (`admin`):** Mengelola data kamar, menempatkan dan memproses *check-out* penghuni, mengirim/menghapus tagihan, memantau grafik pendapatan interaktif, menanggapi pengaduan prioritas, memantau audit log, serta berkomunikasi melalui chat umum maupun chat pribadi dengan penghuni.
* **Penghuni Kos (`penghuni`):** Melihat informasi kamar dan riwayat tagihan, melunasi tagihan sewa, mengirim pengaduan fasilitas, serta berkomunikasi melalui forum umum, chat pribadi dengan pengelola, maupun grup internal sesama penghuni.

## 6. Functional Requirements (FR)
* **FR-01:** Sistem menyediakan autentikasi berbasis peran untuk **Pengelola Kos** dan **Penghuni Kos** aktif.
* **FR-02:** Sistem mampu melakukan operasi CRUD data kamar kos dengan validasi anti-duplikasi nomor kamar dan penguncian status kamar yang sedang dihuni.
* **FR-03:** Sistem mampu mengelola penempatan penghuni baru, pembaruan profil, serta proses *check-out* penghuni (menonaktifkan akses login dan mengosongkan kamar otomatis).
* **FR-04:** Sistem mampu membuat tagihan sewa, menghapus tagihan belum lunas, memproses pembayaran multi-metode (`Tunai`, `Transfer Bank`, `E-Wallet`), dan menampilkan grafik pendapatan interaktif.
* **FR-05:** Sistem mampu menerima pengaduan fasilitas dan mengevaluasi tingkat urgensinya (`Grade A`–`D`) menggunakan AI Evaluator yang dilindungi pola *Retry (Exponential Backoff)* dan *Graceful Fallback*.
* **FR-06:** Sistem mencatat seluruh aktivitas HTTP API ke dalam tabel `audit_logs` di PostgreSQL.
* **FR-07:** Sistem menyediakan komunikasi WebSocket *real-time* (pembaruan status hunian otomatis tiap 5 detik, notifikasi pesan masuk 30 detik, forum umum, chat pribadi DM, dan grup khusus penghuni).

## 7. Non-Functional Requirements (NFR)
* **NFR-01 (Keamanan):** Konfigurasi sensitif (`DATABASE_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`) disimpan dalam `.env` / `.env.local` yang dikecualikan di `.gitignore`, dan kata sandi pengguna di-hash menggunakan SHA-256.
* **NFR-02 (Reliabilitas):** Gangguan pada layanan AI utama tidak menggagalkan pengaduan penghuni berkat maksimal 3x *retry* dan *fallback* aturan lokal.
* **NFR-03 (Performa):** Halaman katalog kamar tersedia dalam mode CSR (`/csr`) dan SSR (`/ssr`) yang terukur melalui Google Chrome Lighthouse dengan skor performa di atas 90.

## 8. Ruang Lingkup & Batasan Sistem
* **Ruang Lingkup:** Autentikasi 2 role, manajemen kamar & penghuni, tagihan & grafik pendapatan, pengaduan AI Evaluator, WebSocket chat & monitoring 5 detik, serta pengujian performa CSR vs SSR.
* **Batasan Sistem:** Proses pelunasan tagihan menggunakan simulasi pencatatan transaksi internal dan kode transaksi unik (`UUID`), belum terhubung langsung ke API *payment gateway* perbankan eksternal.

## 9. Potensi Risiko Keamanan & Mitigasi
1. **SQL Injection:** Dimitrigasi dengan menggunakan SQLAlchemy ORM sehingga seluruh kueri memakai *parameterized query*.
2. **Kebocoran Kredensial Database & Konfigurasi:** Dimitrigasi dengan menyimpan kredensial pada berkas `.env` / `.env.local` dan memasukkannya ke dalam `.gitignore`.
3. **Input Data Tidak Valid / Manipulasi Payload:** Dimitrigasi dengan validasi skema ketat menggunakan Pydantic DTO pada setiap endpoint REST API (mengembalikan HTTP `422 Unprocessable Entity`) serta validasi di sisi klien.
