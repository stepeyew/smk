from pydantic import BaseModel, Field, field_validator
from typing import Literal

class RoomCreateRequest(BaseModel):
    nomor_kamar: str = Field(..., min_length=2, max_length=10, examples=["A-01"])
    tipe: Literal["VIP", "Reguler"]
    harga_bulanan: float = Field(..., gt=0, examples=[1500000])

class RoomStatusUpdate(BaseModel):
    status: Literal["tersedia", "terisi", "perbaikan"]

class BookingCreateRequest(BaseModel):
    user_id: int = Field(..., gt=0)
    room_id: int = Field(..., gt=0)
    durasi_bulan: int = Field(..., ge=1, le=24)

class PaymentCreateRequest(BaseModel):
    booking_id: int = Field(..., gt=0)
    metode: Literal["cash", "transfer", "ewallet"]

class GradingSummary(BaseModel):
    grade: Literal["A", "B", "C", "D"]
    similarity_score: float = Field(..., ge=0.0, le=1.0)
    notes: str

class ComplaintCreateRequest(BaseModel):
    user_id: int = Field(..., gt=0)
    room_id: int = Field(..., gt=0)
    deskripsi_keluhan: str = Field(..., min_length=5, max_length=500, examples=["Korsleting listrik dan air kamar mandi mati total"])
    simulate_failure_mode: Literal["none", "transient", "permanent"] = "none"
