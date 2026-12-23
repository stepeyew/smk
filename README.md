# Sistem Manajemen Kos (SMK)

Aplikasi web terintegrasi untuk mengelola ketersediaan kamar kos, pemesanan sewa, pembayaran, evaluasi otomatis pengaduan fasilitas berbasis AI, serta pemantauan aktivitas secara real-time.

## Pembagian Tugas Kelompok
* **Anggota 1 (Backend & Database):** Arsitektur berlapis (*Layered Architecture*), prinsip SOLID, PostgreSQL + SQLAlchemy + Alembic, Audit Log (`namedtuple`, `Counter`, `defaultdict`, `set`), REST API FastAPI, AI Evaluator, Retry & Fallback, Unit Testing (`pytest`), serta GitHub Actions CI/CD.
* **Anggota 2 (Frontend & Real-Time):** Antarmuka Next.js (Dashboard, Manajemen Data, Detail Data), implementasi perbandingan CSR (`/csr`) & SSR (`/ssr`), server WebSocket real-time (`Node.js`), serta pengujian performa Chrome Lighthouse.

## Struktur Proyek
```text
smk/
├── backend/                # FastAPI, SOLID, Layered Architecture, Alembic, Pytest
├── frontend/               # Next.js (Dashboard, /csr, /ssr, Live Monitoring)
├── websocket-server/       # Node.js WebSocket server (setInterval 5s)
├── docs/                   # PRD.md, API-Documentation.md, UseCase.png, ClassDiagram.png, ERD.png
├── logs/                   # Structured JSON log untuk Retry & Fallback
└── .github/workflows/      # GitHub Actions CI/CD pipeline
```

## Cara Menjalankan Aplikasi Secara Lokal

### 1. Backend (FastAPI & PostgreSQL)
```bash
cd backend
pip install -r requirements.txt
# Pastikan file .env sudah diisi DATABASE_URL dan SECRET_TOKEN
uvicorn main:app --reload
```
Akses Swagger UI: `http://localhost:8000/docs`

### 2. WebSocket Server (Node.js)
```bash
cd websocket-server
npm install
node server.js
```
Server berjalan di `ws://localhost:8080`

### 3. Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```
Akses aplikasi web: `http://localhost:3000` (Halaman perbandingan: `/csr`, `/ssr`, `/monitoring`)

## Hasil Pengujian Performa Lighthouse (Fast 3G)

| Metrik | CSR (`/csr`) | SSR (`/ssr`) |
| :--- | :--- | :--- |
| **First Contentful Paint (FCP)** | ... s | ... s |
| **Largest Contentful Paint (LCP)** | ... s | ... s |
| **Performance Score** | ... | ... |

**Analisis Perbandingan:**
Halaman `/ssr` merender struktur HTML beserta daftar kamar langsung di sisi server sehingga elemen utama tampil lebih cepat tanpa menunggu *round-trip* JavaScript `fetch()` di browser seperti pada halaman `/csr`.

## Hasil Pengujian Performa Lighthouse (Mobile / Fast 3G)

| Metrik | CSR (`/csr`) | SSR (`/ssr`) |
| :--- | :--- | :--- |
| **Performance Score** | `94` | `92` |
| **First Contentful Paint (FCP)** | `0.6 s` | `0.6 s` |
| **Largest Contentful Paint (LCP)** | `0.6 s` | `0.6 s` |
| **Total Blocking Time (TBT)** | `280 ms` | `350 ms` |
| **Cumulative Layout Shift (CLS)** | `0.005` | `0` |

**Analisis Perbandingan:**
* Kedua halaman mencapai skor performa tinggi di atas 90 (`94` pada CSR dan `92` pada SSR) dengan waktu FCP dan LCP `0.6 s` pada pengujian lokal.
* Halaman `/ssr` memiliki **Cumulative Layout Shift (CLS) `0`** karena daftar kamar sudah dirender langsung di dalam HTML awal dari server (`getServerSideProps`), sehingga tata letak tidak bergeser saat data dimuat, sedangkan pada `/csr` terjadi sedikit pergeseran tata letak (`0.005`) saat transisi dari *loading state* ke daftar kartu kamar.
