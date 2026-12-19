# Sistem Manajemen Kos (SMK)

Aplikasi web untuk pengelolaan operasional kos, meliputi manajemen kamar, transaksi sewa dan pembayaran, penanganan keluhan penghuni dengan AI Evaluator (retry & fallback), serta pencatatan audit log.

## Struktur Proyek

```text
smk/
├── backend/          # REST API dengan FastAPI, SQLAlchemy, dan PostgreSQL
├── frontend/         # Dashboard operasional dengan Next.js dan Tailwind CSS
└── .env              # Konfigurasi environment (DATABASE_URL, dll.)
```

## Prasyarat

- **Python** 3.13+ (atau sesuai virtual environment di `backend/.venv`)
- **Node.js** 18+ dan `npm`
- **PostgreSQL** (misalnya Supabase) yang dikonfigurasi pada file `.env` di root proyek:
  ```env
  DATABASE_URL=postgresql://user:password@host:port/dbname
  ```

## Cara Menjalankan

### 1. Backend (FastAPI)

Masuk ke folder `backend/`, instal dependensi (jika belum), lalu jalankan server:

```powershell
cd backend
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\uvicorn.exe main:app --reload
```

Backend akan berjalan di `http://localhost:8000` (dokumentasi Swagger tersedia di `http://localhost:8000/docs`).

> **Catatan:** Jika database masih kosong, buat minimal satu data penghuni (`User` ID `1`) agar transaksi sewa dan keluhan dapat disimpan:
> ```powershell
> .\.venv\Scripts\python.exe -c "from database import SessionLocal; from models.domain_models import User; db = SessionLocal(); db.add(User(id=1, nama='Penghuni Demo', email='penghuni1@kos.id', password_hash='demo', role='penghuni')); db.commit()"
> ```

### 2. Frontend (Next.js)

Buka terminal baru, masuk ke folder `frontend/`, lalu jalankan development server:

```powershell
cd frontend
npm install
npm run dev
```

Frontend akan berjalan di `http://localhost:3000` dan terhubung otomatis ke `http://localhost:8000/api` (dapat diubah melalui variabel `NEXT_PUBLIC_API_URL` di `frontend/.env.local`).

## Fitur Utama

- **Manajemen Kamar**: Tambah kamar (`Reguler` / `VIP`), filter berdasarkan status (`tersedia`, `terisi`, `perbaikan`), ubah status, dan hapus kamar.
- **Sewa & Pembayaran**: Buat transaksi sewa kamar (validasi minimal 3 bulan untuk tipe `VIP`) dan proses pembayaran (`transfer`, `ewallet`, `cash`).
- **Keluhan Penghuni**: Kirim keluhan dengan evaluasi prioritas otomatis (`Grade A–D`) serta simulasi mode ketahanan (`none`, `transient`, `permanent` fallback).
- **Audit Log**: Ringkasan aktivitas endpoint yang tercatat otomatis oleh middleware backend.
