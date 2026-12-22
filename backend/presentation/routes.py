import hashlib
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models.domain_models import User, Room, Booking, Payment, Complaint
from schemas.dto import (
    LoginRequest,
    ProfileUpdateRequest,
    RoomCreateRequest,
    RoomStatusUpdate,
    AssignTenantRequest,
    UpdateTenantRequest,
    BookingCreateRequest,
    SendBillRequest,
    PayBillRequest,
    PaymentCreateRequest,
    ComplaintCreateRequest,
    ComplaintReplyRequest,
)
from data_access.repositories import PostgresRoomRepository, PostgresBookingRepository
from business_logic.services import KosManagementService
from business_logic.payments import CashPayment, TransferPayment, DigitalWalletPayment
from business_logic.exceptions import DomainError, ResourceNotFoundError
from ai_evaluator.evaluator import MockAIEvaluator
from retry_fallback.resilience import ResilientAIEvaluationService
from audit_log.tracker import global_log_tracker

router = APIRouter(prefix="/api", tags=["Sistem Manajemen Kos"])

def hash_password(plain: str) -> str:
    return hashlib.sha256(plain.encode("utf-8")).hexdigest()

def get_kos_service(db: Session = Depends(get_db)) -> KosManagementService:
    return KosManagementService(
        room_repo=PostgresRoomRepository(db),
        booking_repo=PostgresBookingRepository(db),
    )

# ==========================================
# 1. AUTENTIKASI & PROFIL (ADMIN & PENGHUNI)
# ==========================================
@router.post("/auth/login", status_code=status.HTTP_200_OK)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == payload.username).first()
    if not user or user.status_akun == "keluar" or user.password_hash != hash_password(payload.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Username atau password salah, atau akun sudah tidak aktif.",
        )

    room_info = None
    if user.room_id:
        room = db.query(Room).filter(Room.id == user.room_id).first()
        if room:
            room_info = {
                "id": room.id,
                "nomor_kamar": room.nomor_kamar,
                "tipe": room.tipe,
                "harga_bulanan": room.harga_bulanan,
                "deskripsi": room.deskripsi,
                "status": room.status,
            }
    return {
        "user": {
            "id": user.id,
            "nama": user.nama,
            "username": user.username,
            "email": user.email,
            "no_hp": user.no_hp,
            "role": user.role,
            "room_id": user.room_id,
            "room": room_info,
        }
    }

@router.get("/auth/me/{user_id}", status_code=status.HTTP_200_OK)
def get_current_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Pengguna tidak ditemukan.")
    room_info = None
    if user.room_id:
        room = db.query(Room).filter(Room.id == user.room_id).first()
        if room:
            room_info = {
                "id": room.id,
                "nomor_kamar": room.nomor_kamar,
                "tipe": room.tipe,
                "harga_bulanan": room.harga_bulanan,
                "deskripsi": room.deskripsi,
                "status": room.status,
            }
    return {
        "id": user.id,
        "nama": user.nama,
        "username": user.username,
        "email": user.email,
        "no_hp": user.no_hp,
        "role": user.role,
        "room_id": user.room_id,
        "room": room_info,
    }

@router.put("/auth/profile/{user_id}", status_code=status.HTTP_200_OK)
def update_profile(user_id: int, payload: ProfileUpdateRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Pengguna tidak ditemukan.")

    user.nama = payload.nama
    if payload.email is not None:
        user.email = payload.email
    if payload.no_hp is not None:
        user.no_hp = payload.no_hp
    if payload.password_baru and payload.password_baru.strip():
        user.password_hash = hash_password(payload.password_baru.strip())

    db.commit()
    db.refresh(user)
    return {
        "message": "Profil berhasil diperbarui.",
        "user": {
            "id": user.id,
            "nama": user.nama,
            "username": user.username,
            "email": user.email,
            "no_hp": user.no_hp,
            "role": user.role,
            "room_id": user.room_id,
        },
    }

# ==========================================
# 2. DATA PENGHUNI & PENEMPATAN KAMAR
# ==========================================
@router.get("/users", status_code=status.HTTP_200_OK)
def list_users(db: Session = Depends(get_db)):
    users = db.query(User).order_by(User.id.asc()).all()
    result = []
    for u in users:
        room = db.query(Room).filter(Room.id == u.room_id).first() if u.room_id else None
        
        # Jika penghuni sudah keluar (room_id = None), cari kamar terakhir dari riwayat booking
        riwayat_kamar = room.nomor_kamar if room else None
        if not riwayat_kamar and u.role == "penghuni":
            last_booking = (
                db.query(Booking)
                .filter(Booking.user_id == u.id)
                .order_by(Booking.id.desc())
                .first()
            )
            if last_booking:
                last_room = db.query(Room).filter(Room.id == last_booking.room_id).first()
                riwayat_kamar = last_room.nomor_kamar if last_room else None

        result.append({
            "id": u.id,
            "nama": u.nama,
            "username": u.username,
            "email": u.email,
            "no_hp": u.no_hp,
            "role": u.role,
            "status_akun": u.status_akun or "aktif",
            "room_id": u.room_id,
            "nomor_kamar": riwayat_kamar,
        })
    return result

@router.post("/admin/assign-tenant", status_code=status.HTTP_201_CREATED)
def assign_tenant_to_room(
    payload: AssignTenantRequest,
    service: KosManagementService = Depends(get_kos_service),
    db: Session = Depends(get_db),
):
    existing_user = db.query(User).filter(User.username == payload.username).first()
    if existing_user:
        raise HTTPException(status_code=400, detail=f"Username '{payload.username}' sudah digunakan.")

    room = db.query(Room).filter(Room.id == payload.room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Kamar tidak ditemukan.")
    if room.status != "tersedia":
        raise HTTPException(status_code=400, detail=f"Kamar {room.nomor_kamar} sedang {room.status}.")

    # Buat akun penghuni baru
    tenant = User(
        nama=payload.nama,
        username=payload.username,
        no_hp=payload.no_hp,
        password_hash=hash_password(payload.password),
        role="penghuni",
        room_id=room.id,
    )
    db.add(tenant)
    db.commit()
    db.refresh(tenant)

    # Buat booking aktif & ubah status kamar melalui KosManagementService (SOLID)
    try:
        booking = service.book_room(tenant.id, room.id, payload.durasi_bulan)
    except DomainError as e:
        db.delete(tenant)
        db.commit()
        raise HTTPException(status_code=400, detail=str(e))

    return {
        "message": f"Penghuni {tenant.nama} berhasil ditempatkan di kamar {room.nomor_kamar}.",
        "tenant": {
            "id": tenant.id,
            "nama": tenant.nama,
            "username": tenant.username,
            "room_id": room.id,
        },
        "booking_id": booking.id,
    }

# ==========================================
# 3. CRUD PENGHUNI
# ==========================================
@router.put("/admin/tenants/{tenant_id}", status_code=status.HTTP_200_OK)
def update_tenant(tenant_id: int, payload: UpdateTenantRequest, db: Session = Depends(get_db)):
    tenant = db.query(User).filter(User.id == tenant_id, User.role == "penghuni").first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Data penghuni tidak ditemukan.")

    duplicate = db.query(User).filter(User.username == payload.username.strip(), User.id != tenant_id).first()
    if duplicate:
        raise HTTPException(status_code=400, detail=f"Username '{payload.username}' sudah digunakan.")

    if payload.room_id and payload.room_id != tenant.room_id:
        new_room = db.query(Room).filter(Room.id == payload.room_id).first()
        if not new_room:
            raise HTTPException(status_code=404, detail="Kamar tujuan tidak ditemukan.")
        if new_room.status != "tersedia":
            raise HTTPException(status_code=400, detail=f"Kamar {new_room.nomor_kamar} sedang {new_room.status}.")

        if tenant.room_id:
            old_room = db.query(Room).filter(Room.id == tenant.room_id).first()
            if old_room:
                old_room.status = "tersedia"

        new_room.status = "terisi"
        tenant.room_id = new_room.id

    tenant.nama = payload.nama.strip()
    tenant.username = payload.username.strip()
    tenant.no_hp = payload.no_hp.strip()
    if payload.password_baru and payload.password_baru.strip():
        tenant.password_hash = hash_password(payload.password_baru.strip())

    db.commit()
    db.refresh(tenant)
    return {"message": f"Data penghuni {tenant.nama} berhasil diperbarui."}

# ==========================================
# 3. CRUD KAMAR
# ==========================================
@router.post("/rooms", status_code=status.HTTP_201_CREATED)
def create_room(payload: RoomCreateRequest, db: Session = Depends(get_db)):
    existing = db.query(Room).filter(Room.nomor_kamar == payload.nomor_kamar).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Nomor kamar '{payload.nomor_kamar}' sudah terdaftar.",
        )
    repo = PostgresRoomRepository(db)
    return repo.create(payload.nomor_kamar, payload.tipe, payload.harga_bulanan, payload.deskripsi)

@router.get("/rooms", status_code=status.HTTP_200_OK)
def list_rooms(db: Session = Depends(get_db)):
    rooms = PostgresRoomRepository(db).get_all()
    result = []
    for r in rooms:
        penghuni = (
            db.query(User)
            .filter(User.room_id == r.id, User.role == "penghuni", User.status_akun == "aktif")
            .first()
        )
        result.append({
            "id": r.id,
            "nomor_kamar": r.nomor_kamar,
            "tipe": r.tipe,
            "harga_bulanan": r.harga_bulanan,
            "deskripsi": r.deskripsi,
            "status": r.status,
            "penghuni_nama": penghuni.nama if penghuni else None,
            "penghuni_username": penghuni.username if penghuni else None,
        })
    return result

@router.put("/rooms/{room_id}", status_code=status.HTTP_200_OK)
def update_room(room_id: int, payload: RoomCreateRequest, db: Session = Depends(get_db)):
    repo = PostgresRoomRepository(db)
    room = repo.get_by_id(room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Kamar tidak ditemukan")

    duplicate = db.query(Room).filter(Room.nomor_kamar == payload.nomor_kamar, Room.id != room_id).first()
    if duplicate:
        raise HTTPException(
            status_code=400,
            detail=f"Nomor kamar '{payload.nomor_kamar}' sudah digunakan kamar lain.",
        )

    room.nomor_kamar = payload.nomor_kamar
    room.tipe = payload.tipe
    room.harga_bulanan = payload.harga_bulanan
    room.deskripsi = payload.deskripsi
    db.commit()
    db.refresh(room)
    return room

@router.patch("/rooms/{room_id}/status", status_code=status.HTTP_200_OK)
def update_room_status(room_id: int, payload: RoomStatusUpdate, db: Session = Depends(get_db)):
    repo = PostgresRoomRepository(db)
    room = repo.get_by_id(room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Kamar tidak ditemukan")

    active_tenant = (
        db.query(User)
        .filter(User.room_id == room_id, User.role == "penghuni", User.status_akun == "aktif")
        .first()
    )
    if active_tenant and payload.status in ["tersedia", "perbaikan"]:
        raise HTTPException(
            status_code=400,
            detail=f"Kamar {room.nomor_kamar} sedang ditempati oleh {active_tenant.nama}. Lakukan Check-Out penghuni terlebih dahulu sebelum mengubah status kamar.",
        )

    return repo.update_status(room, payload.status)


@router.delete("/rooms/{room_id}", status_code=status.HTTP_200_OK)
def delete_room(room_id: int, db: Session = Depends(get_db)):
    repo = PostgresRoomRepository(db)
    room = repo.get_by_id(room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Kamar tidak ditemukan")

    # Cek apakah kamar masih ditempati penghuni atau memiliki riwayat sewa/pengaduan
    has_tenant = db.query(User).filter(User.room_id == room_id).first()
    has_booking = db.query(Booking).filter(Booking.room_id == room_id).first()
    has_complaint = db.query(Complaint).filter(Complaint.room_id == room_id).first()

    if has_tenant or has_booking or has_complaint:
        raise HTTPException(
            status_code=400,
            detail=f"Kamar {room.nomor_kamar} tidak dapat dihapus karena masih ditempati penghuni atau memiliki riwayat sewa/keluhan.",
        )

    repo.delete(room)
    return {"message": f"Kamar {room.nomor_kamar} berhasil dihapus"}

@router.post("/admin/checkout-tenant/{tenant_id}", status_code=status.HTTP_200_OK)
def checkout_tenant(tenant_id: int, db: Session = Depends(get_db)):
    tenant = db.query(User).filter(User.id == tenant_id, User.role == "penghuni").first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Data penghuni tidak ditemukan.")

    kamar_lama = "-"
    if tenant.room_id:
        room = db.query(Room).filter(Room.id == tenant.room_id).first()
        if room:
            kamar_lama = room.nomor_kamar
            room.status = "tersedia"

    # Tandai booking aktif menjadi selesai
    active_bookings = db.query(Booking).filter(Booking.user_id == tenant.id, Booking.status_sewa == "aktif").all()
    for b in active_bookings:
        b.status_sewa = "selesai"

    # Nonaktifkan akun login penghuni & bebaskan username agar bisa dipakai ulang jika perlu
    tenant.status_akun = "keluar"
    tenant.username = f"keluar_{tenant.id}_{tenant.username}"
    tenant.room_id = None

    db.commit()
    return {
        "message": f"Penghuni {tenant.nama} telah check-out dari Kamar {kamar_lama}. Akun login dinonaktifkan dan kamar kembali tersedia."
    }


# ==========================================
# 4. SEWA, KIRIM TAGIHAN & PEMBAYARAN (SINKRON)
# ==========================================
@router.post("/bookings", status_code=status.HTTP_201_CREATED)
def create_booking(payload: BookingCreateRequest, service: KosManagementService = Depends(get_kos_service)):
    try:
        return service.book_room(payload.user_id, payload.room_id, payload.durasi_bulan)
    except ResourceNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except DomainError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/admin/send-bill", status_code=status.HTTP_201_CREATED)
def send_bill_to_tenant(payload: SendBillRequest, db: Session = Depends(get_db)):
    tenant = db.query(User).filter(User.id == payload.user_id, User.role == "penghuni").first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Penghuni tidak ditemukan.")

    booking = (
        db.query(Booking)
        .filter(Booking.user_id == tenant.id)
        .order_by(Booking.id.desc())
        .first()
    )
    if not booking:
        raise HTTPException(status_code=400, detail="Penghuni belum memiliki data sewa kamar aktif.")

    room = db.query(Room).filter(Room.id == booking.room_id).first()
    nominal = payload.jumlah_bayar if payload.jumlah_bayar else (room.harga_bulanan if room else booking.total_tagihan)

    try:
        due_date = datetime.strptime(payload.jatuh_tempo, "%Y-%m-%d")
    except ValueError:
        raise HTTPException(status_code=400, detail="Format jatuh tempo harus YYYY-MM-DD.")

    bill = Payment(
        booking_id=booking.id,
        kode_transaksi=str(uuid.uuid4()),
        bulan_tagihan=payload.bulan_tagihan,
        jatuh_tempo=due_date,
        jumlah_bayar=nominal,
        metode_bayar="belum_dipilih",
        status_bayar="perlu_dibayar",
        tanggal_bayar=None,
    )
    db.add(bill)
    db.commit()
    db.refresh(bill)
    return {"message": f"Tagihan berhasil dikirim ke {tenant.nama}.", "bill_id": bill.id}

@router.delete("/admin/bills/{payment_id}", status_code=status.HTTP_200_OK)
def delete_unpaid_bill(payment_id: int, db: Session = Depends(get_db)):
    bill = db.query(Payment).filter(Payment.id == payment_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Data tagihan tidak ditemukan.")
    if bill.status_bayar == "lunas":
        raise HTTPException(
            status_code=400,
            detail="Tagihan yang sudah berstatus LUNAS tidak dapat dihapus demi menjaga integritas laporan keuangan.",
        )
    db.delete(bill)
    db.commit()
    return {"message": f"Tagihan '{bill.bulan_tagihan}' berhasil dibatalkan dan dihapus."}


@router.get("/payments", status_code=status.HTTP_200_OK)
def list_all_payments(user_id: int = None, db: Session = Depends(get_db)):
    payments = db.query(Payment).order_by(Payment.id.desc()).all()
    result = []
    for p in payments:
        booking = db.query(Booking).filter(Booking.id == p.booking_id).first()
        if user_id and booking and booking.user_id != user_id:
            continue
        tenant = db.query(User).filter(User.id == booking.user_id).first() if booking else None
        room = db.query(Room).filter(Room.id == booking.room_id).first() if booking else None
        result.append({
            "id": p.id,
            "booking_id": p.booking_id,
            "kode_transaksi": p.kode_transaksi,
            "bulan_tagihan": p.bulan_tagihan,
            "jatuh_tempo": p.jatuh_tempo.strftime("%Y-%m-%d") if p.jatuh_tempo else "-",
            "jumlah_bayar": p.jumlah_bayar,
            "metode_bayar": p.metode_bayar,
            "status_bayar": p.status_bayar,
            "tanggal_bayar": p.tanggal_bayar.strftime("%Y-%m-%d %H:%M") if p.tanggal_bayar else None,
            "penghuni_id": tenant.id if tenant else None,
            "penghuni_nama": tenant.nama if tenant else "Penghuni",
            "nomor_kamar": room.nomor_kamar if room else "-",
        })
    return result

@router.post("/tenant/pay-bill/{payment_id}", status_code=status.HTTP_200_OK)
def pay_tenant_bill(payment_id: int, payload: PayBillRequest, db: Session = Depends(get_db)):
    bill = db.query(Payment).filter(Payment.id == payment_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Tagihan tidak ditemukan.")
    if bill.status_bayar == "lunas":
        raise HTTPException(status_code=400, detail="Tagihan ini sudah lunas.")

    payment_strategies = {
        "cash": CashPayment(),
        "transfer": TransferPayment(),
        "ewallet": DigitalWalletPayment(),
    }
    trx_result = payment_strategies[payload.metode].process_payment(bill.jumlah_bayar)

    bill.kode_transaksi = trx_result["kode_transaksi"]
    bill.jumlah_bayar = trx_result["tagihan_pokok"]  # Tetap Rp 1.500.000 untuk pemilik kos
    bill.metode_bayar = trx_result["metode"]
    bill.status_bayar = "lunas"
    bill.tanggal_bayar = datetime.utcnow()

    db.commit()
    db.refresh(bill)
    return {"message": "Pembayaran berhasil dan berstatus LUNAS.", "detail": trx_result}

@router.post("/payments", status_code=status.HTTP_201_CREATED)
def process_payment(payload: PaymentCreateRequest, service: KosManagementService = Depends(get_kos_service)):
    payment_strategies = {
        "cash": CashPayment(),
        "transfer": TransferPayment(),
        "ewallet": DigitalWalletPayment(),
    }
    try:
        payment, detail = service.pay_booking(payload.booking_id, payment_strategies[payload.metode])
        return {"payment_id": payment.id, "detail": detail}
    except ResourceNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except DomainError as e:
        raise HTTPException(status_code=400, detail=str(e))

# ==========================================
# 5. PENGADUAN (AI EVALUATOR + BALASAN ADMIN)
# ==========================================
@router.post("/complaints", status_code=status.HTTP_201_CREATED)
def submit_complaint(payload: ComplaintCreateRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == payload.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Penghuni tidak ditemukan.")
    room = db.query(Room).filter(Room.id == payload.room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Kamar tidak ditemukan.")

    evaluator = MockAIEvaluator(failure_mode=payload.simulate_failure_mode)
    resilient_service = ResilientAIEvaluationService(evaluator=evaluator, max_retries=3, base_delay=0.5)
    grading, is_fallback = resilient_service.evaluate_with_resilience(payload.deskripsi_keluhan)

    complaint = Complaint(
        user_id=payload.user_id,
        room_id=payload.room_id,
        deskripsi_keluhan=payload.deskripsi_keluhan,
        grade=grading.grade,
        similarity_score=grading.similarity_score,
        notes=grading.notes,
        is_fallback=str(is_fallback).lower(),
        balasan_pengelola=None,
        status_penanganan="menunggu",
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    return {
        "complaint_id": complaint.id,
        "evaluation": grading.model_dump(),
        "is_fallback": is_fallback,
    }

@router.get("/complaints", status_code=status.HTTP_200_OK)
def list_complaints(user_id: int = None, db: Session = Depends(get_db)):
    query = db.query(Complaint).order_by(Complaint.id.desc())
    if user_id:
        query = query.filter(Complaint.user_id == user_id)
    complaints = query.all()
    result = []
    for c in complaints:
        tenant = db.query(User).filter(User.id == c.user_id).first()
        room = db.query(Room).filter(Room.id == c.room_id).first()
        result.append({
            "id": c.id,
            "user_id": c.user_id,
            "penghuni_nama": tenant.nama if tenant else f"Penghuni #{c.user_id}",
            "room_id": c.room_id,
            "nomor_kamar": room.nomor_kamar if room else f"Kamar #{c.room_id}",
            "deskripsi_keluhan": c.deskripsi_keluhan,
            "grade": c.grade,
            "similarity_score": c.similarity_score,
            "notes": c.notes,
            "is_fallback": c.is_fallback,
            "balasan_pengelola": c.balasan_pengelola,
            "status_penanganan": c.status_penanganan,
            "created_at": c.created_at.strftime("%Y-%m-%d %H:%M") if c.created_at else "-",
        })
    return result

@router.patch("/admin/complaints/{complaint_id}/reply", status_code=status.HTTP_200_OK)
def reply_complaint(complaint_id: int, payload: ComplaintReplyRequest, db: Session = Depends(get_db)):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Data pengaduan tidak ditemukan.")

    complaint.balasan_pengelola = payload.balasan_pengelola
    complaint.status_penanganan = payload.status_penanganan
    db.commit()
    db.refresh(complaint)
    return {"message": "Balasan dan status pengaduan berhasil diperbarui.", "complaint": complaint}

# ==========================================
# 6. AUDIT LOG
# ==========================================
@router.get("/audit-logs", status_code=status.HTTP_200_OK)
def get_audit_log_summary():
    return global_log_tracker.get_summary()
