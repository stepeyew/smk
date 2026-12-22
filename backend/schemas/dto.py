import re
from pydantic import BaseModel, Field, field_validator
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
    no_hp: str = Field(..., min_length=8, max_length=20)
    durasi_bulan: int = Field(default=1, ge=1, le=24)

    @field_validator("nama")
    @classmethod
    def validate_nama_no_digits(cls, v: str) -> str:
        cleaned = v.strip()
        if any(char.isdigit() for char in cleaned):
            raise ValueError("Nama penghuni tidak boleh mengandung angka.")
        return cleaned

    @field_validator("no_hp")
    @classmethod
    def validate_no_hp_digits_only(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned.isdigit():
            raise ValueError("Nomor HP hanya boleh berisi angka (tidak boleh ada huruf atau spasi).")
        return cleaned

class UpdateTenantRequest(BaseModel):
    nama: str = Field(..., min_length=2, max_length=100)
    username: str = Field(..., min_length=3, max_length=50)
    no_hp: str = Field(..., min_length=8, max_length=20)
    room_id: Optional[int] = Field(default=None, gt=0)
    password_baru: Optional[str] = Field(default=None, min_length=4, max_length=100)

    @field_validator("nama")
    @classmethod
    def validate_nama_no_digits(cls, v: str) -> str:
        cleaned = v.strip()
        if any(char.isdigit() for char in cleaned):
            raise ValueError("Nama penghuni tidak boleh mengandung angka.")
        return cleaned

    @field_validator("no_hp")
    @classmethod
    def validate_no_hp_digits_only(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned.isdigit():
            raise ValueError("Nomor HP hanya boleh berisi angka.")
        return cleaned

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

# --- 6. VALIDASI INPUT NOMOR KAMAR ---
class RoomCreateRequest(BaseModel):
    nomor_kamar: str = Field(..., min_length=3, max_length=10, examples=["A-01"])
    tipe: Literal["VIP", "Reguler"]
    harga_bulanan: float = Field(..., gt=0, examples=[1500000])
    deskripsi: str = Field(default="Kamar mandi dalam, kasur, lemari, WiFi", max_length=255)

    @field_validator("nomor_kamar")
    @classmethod
    def validate_nomor_kamar_format(cls, v: str) -> str:
        cleaned = v.strip().upper()
        if not re.match(r"^[A-Z]+-\d{2,}$", cleaned):
            raise ValueError('Format nomor kamar tidak valid. Harus dalam bentuk contoh "A-01" (Huruf-Angka, misal A-01 atau B-02).')
        return cleaned