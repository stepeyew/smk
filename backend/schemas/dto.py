from pydantic import BaseModel, Field
from typing import Literal, Optional

# --- 1. AUTENTIKASI & PROFIL ---
class LoginRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=4, max_length=100)

class ProfileUpdateRequest(BaseModel):
    nama: str = Field(..., min_length=2, max_length=100)
    email: Optional[str] = Field(default=None, max_length=100)
    no_hp: Optional[str] = Field(default=None, max_length=20)
    password_baru: Optional[str] = Field(default=None, min_length=4, max_length=100)

# --- 2. KAMAR (CRUD + DESKRIPSI) ---
class RoomCreateRequest(BaseModel):
    nomor_kamar: str = Field(..., min_length=2, max_length=10, examples=["A-01"])
    tipe: Literal["VIP", "Reguler"]
    harga_bulanan: float = Field(..., gt=0, examples=[1500000])
    deskripsi: str = Field(default="Kamar mandi dalam, kasur, lemari, WiFi", max_length=255)

class RoomStatusUpdate(BaseModel):
    status: Literal["tersedia", "terisi", "perbaikan"]

# --- 3. PENEMPATAN PENGHUNI KE KAMAR (OLEH PENGELOLA) ---
class AssignTenantRequest(BaseModel):
    room_id: int = Field(..., gt=0)
    nama: str = Field(..., min_length=2, max_length=100)
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=4, max_length=100)
    no_hp: Optional[str] = Field(default="-", max_length=20)
    durasi_bulan: int = Field(default=1, ge=1, le=24)

# --- 4. SEWA, KIRIM TAGIHAN & PEMBAYARAN ---
class BookingCreateRequest(BaseModel):
    user_id: int = Field(..., gt=0)
    room_id: int = Field(..., gt=0)
    durasi_bulan: int = Field(..., ge=1, le=24)

class SendBillRequest(BaseModel):
    user_id: int = Field(..., gt=0)
    bulan_tagihan: str = Field(..., min_length=3, max_length=50, examples=["Tagihan Januari 2027"])
    jatuh_tempo: str = Field(..., examples=["2027-01-10"])  # Format YYYY-MM-DD
    jumlah_bayar: Optional[float] = Field(default=None, gt=0)

class PayBillRequest(BaseModel):
    metode: Literal["cash", "transfer", "ewallet"]

class PaymentCreateRequest(BaseModel):
    booking_id: int = Field(..., gt=0)
    metode: Literal["cash", "transfer", "ewallet"]

# --- 5. AI EVALUATOR & PENGADUAN PENGHUNI ---
class GradingSummary(BaseModel):
    grade: Literal["A", "B", "C", "D"]
    similarity_score: float = Field(..., ge=0.0, le=1.0)
    notes: str

class ComplaintCreateRequest(BaseModel):
    user_id: int = Field(..., gt=0)
    room_id: int = Field(..., gt=0)
    deskripsi_keluhan: str = Field(..., min_length=5, max_length=500)
    simulate_failure_mode: Literal["none", "transient", "permanent"] = "none"

class ComplaintReplyRequest(BaseModel):
    balasan_pengelola: str = Field(..., min_length=3, max_length=500)
    status_penanganan: Literal["menunggu", "proses", "selesai"]
