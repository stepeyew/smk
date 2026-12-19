from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    nama = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="penghuni")  # admin / penghuni

    bookings = relationship("Booking", back_populates="user")

class Room(Base):
    __tablename__ = "rooms"
    id = Column(Integer, primary_key=True, index=True)
    nomor_kamar = Column(String(10), unique=True, index=True, nullable=False)
    tipe = Column(String(20), nullable=False)  # VIP / Reguler
    harga_bulanan = Column(Float, nullable=False)
    status = Column(String(20), default="tersedia")  # tersedia / terisi / perbaikan

    bookings = relationship("Booking", back_populates="room")

class Booking(Base):
    __tablename__ = "bookings"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    durasi_bulan = Column(Integer, nullable=False)
    total_tagihan = Column(Float, nullable=False)
    status_sewa = Column(String(20), default="aktif")
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="bookings")
    room = relationship("Room", back_populates="bookings")
    payments = relationship("Payment", back_populates="booking")

class Payment(Base):
    __tablename__ = "payments"
    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id"), nullable=False)
    kode_transaksi = Column(String(36), unique=True, nullable=False)  # UUID
    jumlah_bayar = Column(Float, nullable=False)
    metode_bayar = Column(String(30), nullable=False)
    status_bayar = Column(String(20), default="lunas")
    tanggal_bayar = Column(DateTime, default=datetime.utcnow)

    booking = relationship("Booking", back_populates="payments")

class AuditLogModel(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    ip_address = Column(String(45), nullable=False)
    endpoint = Column(String(150), nullable=False)
    status_code = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class Complaint(Base):
    __tablename__ = "complaints"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    deskripsi_keluhan = Column(String(500), nullable=False)
    grade = Column(String(5), nullable=False)           # A (Darurat), B (Tinggi), C (Sedang), D (Rendah)
    similarity_score = Column(Float, nullable=False)    # 0.0 - 1.0
    notes = Column(String(255), nullable=False)
    is_fallback = Column(String(10), default="false")   # Penanda layanan cadangan
    created_at = Column(DateTime, default=datetime.utcnow)
