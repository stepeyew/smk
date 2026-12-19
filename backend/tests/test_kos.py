import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from pydantic import ValidationError

from database import Base, get_db
from main import app
from models.domain_models import User, Room
from data_access.repositories import PostgresRoomRepository, PostgresBookingRepository
from business_logic.services import KosManagementService
from business_logic.payments import CashPayment, TransferPayment, DigitalWalletPayment
from business_logic.exceptions import RoomUnavailableError, InvalidBookingDurationError
from schemas.dto import RoomCreateRequest, GradingSummary
from ai_evaluator.evaluator import MockAIEvaluator
from retry_fallback.resilience import ResilientAIEvaluationService

# Setup database SQLite sementara khusus Unit Testing
SQLALCHEMY_TEST_URL = "sqlite:///./test_kos.db"
engine = create_engine(SQLALCHEMY_TEST_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_database():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    db.add(User(nama="Tester", email="tester@kos.com", password_hash="hash", role="penghuni"))
    db.commit()
    db.close()
    yield
    Base.metadata.drop_all(bind=engine)

# 1. Pengujian Database & Proses Berhasil
def test_create_room_and_booking_success():
    db = TestingSessionLocal()
    service = KosManagementService(PostgresRoomRepository(db), PostgresBookingRepository(db))
    room = service.room_repo.create("B-01", "Reguler", 1000000)
    booking = service.book_room(user_id=1, room_id=room.id, durasi_bulan=2)
    assert booking.total_tagihan == 2000000
    assert room.status == "terisi"
    db.close()

# 2. Pengujian Proses Gagal & Custom Exception (Materi 4)
def test_booking_custom_exceptions():
    db = TestingSessionLocal()
    service = KosManagementService(PostgresRoomRepository(db), PostgresBookingRepository(db))
    vip_room = service.room_repo.create("V-01", "VIP", 2000000)

    # Gagal karena durasi VIP < 3 bulan
    with pytest.raises(InvalidBookingDurationError):
        service.book_room(user_id=1, room_id=vip_room.id, durasi_bulan=1)

    # Berhasil pesan 3 bulan, lalu gagal jika dipesan lagi karena sudah terisi
    service.book_room(user_id=1, room_id=vip_room.id, durasi_bulan=3)
    with pytest.raises(RoomUnavailableError):
        service.book_room(user_id=1, room_id=vip_room.id, durasi_bulan=3)
    db.close()

# 3. Pengujian Validasi Input Pydantic (Materi 6 & 7)
def test_pydantic_validation():
    with pytest.raises(ValidationError):
        RoomCreateRequest(nomor_kamar="A", tipe="SalahTipe", harga_bulanan=-500)
    with pytest.raises(ValidationError):
        GradingSummary(grade="Z", similarity_score=1.5, notes="Invalid")

# 4. Pengujian Implementasi SOLID - OCP & LSP (Materi 2)
def test_solid_payment_polymorphism():
    db = TestingSessionLocal()
    service = KosManagementService(PostgresRoomRepository(db), PostgresBookingRepository(db))
    room = service.room_repo.create("C-01", "Reguler", 1000000)
    booking = service.book_room(user_id=1, room_id=room.id, durasi_bulan=1)

    # Tukar implementasi Cash, Transfer, & DigitalWallet tanpa ubah service
    _, res_cash = service.pay_booking(booking.id, CashPayment())
    _, res_transfer = service.pay_booking(booking.id, TransferPayment())
    _, res_ewallet = service.pay_booking(booking.id, DigitalWalletPayment())

    assert res_cash["total_dibayar"] == 1000000
    assert res_transfer["total_dibayar"] == 1002500
    assert res_ewallet["total_dibayar"] == 1001000
    db.close()

# 5. Pengujian API Endpoint (Materi 6)
def test_api_endpoints():
    res_post = client.post("/api/rooms", json={"nomor_kamar": "D-01", "tipe": "Reguler", "harga_bulanan": 900000})
    assert res_post.status_code == 201
    res_get = client.get("/api/rooms")
    assert res_get.status_code == 200
    assert len(res_get.json()) == 1

# 6. Pengujian Retry & Fallback Service (Materi 8)
def test_retry_and_fallback():
    # Skenario gagal sementara -> berhasil di percobaan ke-3
    transient_eval = MockAIEvaluator(failure_mode="transient")
    resilient_ok = ResilientAIEvaluationService(transient_eval, max_retries=3, base_delay=0.01)
    summary_ok, is_fb_ok = resilient_ok.evaluate_with_resilience("AC rusak")
    assert is_fb_ok is False
    assert summary_ok.grade == "B"

    # Skenario gagal permanen -> masuk Fallback Service
    perm_eval = MockAIEvaluator(failure_mode="permanent")
    resilient_fb = ResilientAIEvaluationService(perm_eval, max_retries=3, base_delay=0.01)
    summary_fb, is_fb_true = resilient_fb.evaluate_with_resilience("Listrik mati")
    assert is_fb_true is True
    assert "[FALLBACK SERVICE]" in summary_fb.notes
