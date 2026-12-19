from models.domain_models import Complaint
from schemas.dto import ComplaintCreateRequest
from ai_evaluator.evaluator import MockAIEvaluator
from retry_fallback.resilience import ResilientAIEvaluationService
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from schemas.dto import RoomCreateRequest, RoomStatusUpdate, BookingCreateRequest, PaymentCreateRequest
from data_access.repositories import PostgresRoomRepository, PostgresBookingRepository
from business_logic.services import KosManagementService
from business_logic.payments import CashPayment, TransferPayment, DigitalWalletPayment
from business_logic.exceptions import DomainError, ResourceNotFoundError
from audit_log.tracker import global_log_tracker

router = APIRouter(prefix="/api", tags=["Sistem Manajemen Kos"])

def get_kos_service(db: Session = Depends(get_db)) -> KosManagementService:
    return KosManagementService(
        room_repo=PostgresRoomRepository(db),
        booking_repo=PostgresBookingRepository(db)
    )

# --- CRUD KAMAR ---
@router.post("/rooms", status_code=status.HTTP_201_CREATED)
def create_room(payload: RoomCreateRequest, db: Session = Depends(get_db)):
    repo = PostgresRoomRepository(db)
    return repo.create(payload.nomor_kamar, payload.tipe, payload.harga_bulanan)

@router.get("/rooms", status_code=status.HTTP_200_OK)
def list_rooms(db: Session = Depends(get_db)):
    return PostgresRoomRepository(db).get_all()

@router.patch("/rooms/{room_id}/status", status_code=status.HTTP_200_OK)
def update_room_status(room_id: int, payload: RoomStatusUpdate, db: Session = Depends(get_db)):
    repo = PostgresRoomRepository(db)
    room = repo.get_by_id(room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Kamar tidak ditemukan")
    return repo.update_status(room, payload.status)

@router.delete("/rooms/{room_id}", status_code=status.HTTP_200_OK)
def delete_room(room_id: int, db: Session = Depends(get_db)):
    repo = PostgresRoomRepository(db)
    room = repo.get_by_id(room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Kamar tidak ditemukan")
    repo.delete(room)
    return {"message": f"Kamar {room.nomor_kamar} berhasil dihapus"}

# --- TRANSAKSI SEWA & PEMBAYARAN (Presentation menangkap Domain Error) ---
@router.post("/bookings", status_code=status.HTTP_201_CREATED)
def create_booking(payload: BookingCreateRequest, service: KosManagementService = Depends(get_kos_service)):
    try:
        return service.book_room(payload.user_id, payload.room_id, payload.durasi_bulan)
    except ResourceNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except DomainError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/payments", status_code=status.HTTP_201_CREATED)
def process_payment(payload: PaymentCreateRequest, service: KosManagementService = Depends(get_kos_service)):
    payment_strategies = {
        "cash": CashPayment(),
        "transfer": TransferPayment(),
        "ewallet": DigitalWalletPayment()
    }
    try:
        payment, detail = service.pay_booking(payload.booking_id, payment_strategies[payload.metode])
        return {"payment_id": payment.id, "detail": detail}
    except ResourceNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except DomainError as e:
        raise HTTPException(status_code=400, detail=str(e))

# --- ENDPOINT MONITORING AUDIT LOG ---
@router.get("/audit-logs", status_code=status.HTTP_200_OK)
def get_audit_log_summary():
    return global_log_tracker.get_summary()

@router.post("/complaints", status_code=status.HTTP_201_CREATED)
def submit_complaint(payload: ComplaintCreateRequest, db: Session = Depends(get_db)):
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
        is_fallback=str(is_fallback).lower()
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    return {
        "complaint_id": complaint.id,
        "evaluation": grading.model_dump(),
        "is_fallback": is_fallback
    }

@router.get("/complaints", status_code=status.HTTP_200_OK)
def list_complaints(db: Session = Depends(get_db)):
    return db.query(Complaint).all()